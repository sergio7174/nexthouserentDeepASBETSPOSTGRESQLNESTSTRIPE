// src/agent/agent.service.ts
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { tool } from "@langchain/core/tools";
import {
  AIMessage,
  BaseMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import {
  Annotation,
  Command,
  END,
  MemorySaver,
  START,
  StateGraph,
  interrupt,
} from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import { AppDb, DRIZZLE_DB } from "../database/database.module";
import {
  bookingDetails,
  houses,
  NewBookingDetail,
  users,
} from "../database/schema";
import { AgentDecision, AgentTurnDto } from "./agent.dto";

const AgentState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (left, right) => left.concat(right),
    default: () => [],
  }),
});

export interface AgentAuthContext {
  userId?: string | number;
  tenantId?: string | number;
  role?: string;
}

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);
  private readonly graph;

  constructor(
    @Inject(DRIZZLE_DB) private readonly db: AppDb,
    @Inject(ConfigService) private readonly configService: ConfigService
  ) {
    const openRouterApiKey =
      this.configService.get<string>("OPENROUTER_API_KEY") ||
      process.env.OPENROUTER_API_KEY;

    this.logger.log(
      `OpenRouter API key configured: ${Boolean(openRouterApiKey)}`
    );

    if (!openRouterApiKey) {
      throw new Error(
        "OPENROUTER_API_KEY is required to initialize the rental agent."
      );
    }

    const modelName =
      this.configService.get<string>("OPENROUTER_MODEL") ||
      process.env.OPENROUTER_MODEL ||
      "meta-llama/llama-3.3-70b-instruct";

    const listHousesTool = tool(
      async ({ limit = 5 }) => {
        const rows = await this.db
          .select({
            id: houses.id,
            houseCode: houses.houseCode,
            city: houses.city,
            state: houses.state,
            RentPrice: houses.RentPrice,
            booked: houses.booked,
          })
          .from(houses)
          .limit(limit);

        return JSON.stringify(rows);
      },
      {
        name: "list_houses",
        description: "List available rental houses from PostgreSQL.",
        schema: z.object({
          limit: z.number().int().min(1).max(25).optional().default(5),
        }),
      }
    );

    const createBookingTool = tool(
      async (args, config) => {
        const effectiveTenantId =
          (config?.configurable?.tenant_id as string | number | undefined) ??
          args.tenant_id;

        const decision = interrupt({
          action: "create_booking",
          args: {
            ...args,
            tenant_id: effectiveTenantId,
          },
        });

        const approved =
          decision === "approve" ||
          (typeof decision === "object" &&
            decision !== null &&
            (decision as { approved?: boolean }).approved === true);

        if (!approved) {
          return JSON.stringify({
            status: "rejected",
            message:
              "Booking creation was rejected by the user; no database record was created.",
          });
        }

        const houseDoc = await this.findHouseByIdOrCode(args.house_id);

        if (!houseDoc) {
          return JSON.stringify({
            status: "error",
            message: `House not found for identifier "${args.house_id}".`,
          });
        }

        const checkIn = new Date(args.check_in_date);
        const checkOut = new Date(args.check_out_date);
        const hasValidDates =
          !Number.isNaN(checkIn.getTime()) && !Number.isNaN(checkOut.getTime());

        const rentalDays = hasValidDates
          ? Math.max(
              0,
              Math.round(
                (checkOut.getTime() - checkIn.getTime()) /
                  (1000 * 60 * 60 * 24)
              )
            )
          : 0;

        const nightlyRate = Number(houseDoc.RentPrice ?? 0);
        const totalAmount = Math.round(nightlyRate * Math.max(1, rentalDays));
        const tenantInfo = await this.resolveTenantInfo(effectiveTenantId);
        const now = new Date();

        const bookingValues: NewBookingDetail = {
          ownerId: houseDoc.ownerId,
          ownerfullname: houseDoc.ownerfullname,
          owneremail: houseDoc.owneremail,
          tenantId: tenantInfo.tenantId,
          tenantfullname: tenantInfo.tenantfullname,
          tenantemail: tenantInfo.tenantemail,
          houseId: houseDoc.id,
          houseCode: houseDoc.houseCode,
          state: houseDoc.state,
          city: houseDoc.city,
          street: houseDoc.street,
          image: houseDoc.image,
          bookedAt: now,
          ownerChecked: false,
          approvalStatus: "notApplied",
          leftdays: rentalDays,
          ContractInitDay: hasValidDates ? checkIn : now,
          notification:
            `Stay ${args.check_in_date} to ${args.check_out_date}`.slice(0, 100),
          RentPrice: nightlyRate,
          contract: false,
          maintenaceRequest: "",
          maintenaceRequestStatus: "None",
          lastPaymentDate: now,
          initialAmountToPay: totalAmount,
          initialAmountToPayStatus: "Not Paid",
          paymentStatus: "unpaid",
          createdAt: now,
          updatedAt: now,
        };

        const [createdBooking] = await this.db
          .insert(bookingDetails)
          .values(bookingValues)
          .returning();

        return JSON.stringify({
          status: "created",
          bookingId: String(createdBooking.id),
          tenantId: createdBooking.tenantId
            ? String(createdBooking.tenantId)
            : null,
          houseCode: createdBooking.houseCode,
          paymentStatus: createdBooking.paymentStatus,
        });
      },
      {
        name: "create_booking",
        description:
          "Create a house booking in PostgreSQL after human approval using a house ID or houseCode.",
        schema: z.object({
          house_id: z
            .string()
            .describe("House integer ID or houseCode such as ARTPTO05"),
          tenant_id: z
            .string()
            .optional()
            .default("unknown")
            .describe("Tenant User integer ID if provided, otherwise 'unknown'"),
          check_in_date: z
            .string()
            .describe("Check-in date in YYYY-MM-DD format"),
          check_out_date: z
            .string()
            .describe("Check-out date in YYYY-MM-DD format"),
        }),
      }
    );

    const tools = [listHousesTool, createBookingTool];
    const toolNode = new ToolNode(tools);

    const llm = new ChatOpenAI({
      model: modelName,
      temperature: 0,
      maxTokens: 512,
      apiKey: openRouterApiKey,
      configuration: {
        baseURL: "https://openrouter.ai/api/v1",
      },
    }).bindTools(tools);

    const callModel = async (state: typeof AgentState.State) => {
      const systemPrompt = new SystemMessage(
        "You are a concise rental assistant. Use list_houses for lookups and create_booking when asked to book a house."
      );
      const response = await llm.invoke([systemPrompt, ...state.messages]);
      return { messages: [response] };
    };

    this.graph = new StateGraph(AgentState)
      .addNode("agent", callModel)
      .addNode("tools", toolNode)
      .addEdge(START, "agent")
      .addConditionalEdges("agent", toolsCondition, {
        tools: "tools",
        [END]: END,
      })
      .addEdge("tools", "agent")
      .compile({ checkpointer: new MemorySaver() });
  }

  private parsePositiveIntId(rawId: unknown): number | null {
    if (typeof rawId === "number") {
      return Number.isSafeInteger(rawId) && rawId > 0 ? rawId : null;
    }
    if (typeof rawId === "string") {
      const trimmed = rawId.trim();
      if (!/^\d+$/.test(trimmed)) return null;
      const parsed = Number(trimmed);
      return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
    }
    return null;
  }

  private async findHouseByIdOrCode(houseIdentifier: string) {
    const numericId = this.parsePositiveIntId(houseIdentifier);
    if (numericId !== null) {
      const [byId] = await this.db
        .select()
        .from(houses)
        .where(eq(houses.id, numericId))
        .limit(1);
      if (byId) return byId;
    }

    const [byCode] = await this.db
      .select()
      .from(houses)
      .where(eq(houses.houseCode, houseIdentifier.trim()))
      .limit(1);

    return byCode ?? null;
  }

  private async resolveTenantInfo(rawTenantId?: string | number) {
    const parsedProvidedId = this.parsePositiveIntId(rawTenantId);
    if (parsedProvidedId !== null) {
      const [userById] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, parsedProvidedId))
        .limit(1);

      if (userById) {
        return {
          tenantId: userById.id,
          tenantfullname: userById.fullName || "Tenant",
          tenantemail: userById.email,
        };
      }

      return {
        tenantId: parsedProvidedId,
        tenantfullname: "Tenant",
        tenantemail: "tenant@example.com",
      };
    }

    const defaultTenantId = this.parsePositiveIntId(
      this.configService.get<string>("DEFAULT_TENANT_ID") ||
        process.env.DEFAULT_TENANT_ID
    );
    if (defaultTenantId !== null) {
      const [defaultUser] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, defaultTenantId))
        .limit(1);

      return {
        tenantId: defaultUser ? defaultUser.id : defaultTenantId,
        tenantfullname: defaultUser?.fullName || "Tenant",
        tenantemail: defaultUser?.email || "tenant@example.com",
      };
    }

    const [fallbackUser] = await this.db.select().from(users).limit(1);
    if (fallbackUser) {
      return {
        tenantId: fallbackUser.id,
        tenantfullname: fallbackUser.fullName || "Tenant",
        tenantemail: fallbackUser.email,
      };
    }

    return {
      tenantId: undefined,
      tenantfullname: "Tenant",
      tenantemail: "tenant@example.com",
    };
  }

  async handleTurn(dto: AgentTurnDto, auth?: AgentAuthContext) {
    const decision: AgentDecision | undefined = dto.decision;
    const trimmedMessage =
      typeof dto.message === "string" ? dto.message.trim() : "";

    if (decision === undefined && trimmedMessage.length === 0) {
      throw new BadRequestException(
        "message is required when decision is not provided"
      );
    }

    if (
      dto.tenant_id !== undefined &&
      typeof dto.tenant_id !== "string" &&
      typeof dto.tenant_id !== "number"
    ) {
      throw new BadRequestException("tenant_id must be a string or number");
    }

    let verifiedTenantId: string | undefined;
    const authTenantNum = this.parsePositiveIntId(auth?.tenantId);
    const bodyTenantNum = this.parsePositiveIntId(dto.tenant_id);

    if (authTenantNum !== null) {
      verifiedTenantId = String(authTenantNum);
    } else if (bodyTenantNum !== null) {
      verifiedTenantId = String(bodyTenantNum);
    } else {
      const resolved = await this.resolveTenantInfo();
      verifiedTenantId = resolved.tenantId
        ? String(resolved.tenantId)
        : undefined;
    }

    if (!verifiedTenantId) {
      this.logger.warn("Rejected agent turn due to missing tenant context");
      throw new UnauthorizedException("Authenticated tenant context required");
    }

    const rawThreadId = dto.thread_id.trim();
    const scopedThreadId = rawThreadId.startsWith(`${verifiedTenantId}::`)
      ? rawThreadId
      : `${verifiedTenantId}::${rawThreadId}`;

    const config = {
      configurable: {
        thread_id: scopedThreadId,
        tenant_id: verifiedTenantId,
      },
      metadata: {
        tenant_id: verifiedTenantId,
        raw_thread_id: rawThreadId,
        scoped_thread_id: scopedThreadId,
        is_resume: decision !== undefined,
      },
    };

    try {
      if (decision !== undefined) {
        const snapshot: any = await this.graph.getState(config);
        const checkpointTenantId = (
          snapshot?.configurable as { tenant_id?: string } | undefined
        )?.tenant_id;

        if (!snapshot?.tasks || snapshot.tasks.length === 0) {
          this.logger.warn(
            `Rejected HITL resume: no active interrupted task on thread ${scopedThreadId}`
          );
          throw new ConflictException(
            "No interrupted workflow found for this thread to resume"
          );
        }

        if (checkpointTenantId && checkpointTenantId !== verifiedTenantId) {
          this.logger.warn(
            `Rejected HITL resume: cross-tenant mismatch on thread ${scopedThreadId}`
          );
          throw new ForbiddenException(
            "Forbidden: thread belongs to another tenant"
          );
        }
      }

      const result =
        decision !== undefined
          ? await this.graph.invoke(new Command({ resume: decision }), config)
          : await this.graph.invoke(
              { messages: [new HumanMessage(trimmedMessage)] },
              config
            );

      let createdBookingId: string | null = null;
      let createdTenantId: string | null = null;

      for (let i = result.messages.length - 1; i >= 0; i--) {
        const msg = result.messages[i];
        if (msg instanceof ToolMessage && typeof msg.content === "string") {
          try {
            const parsed = JSON.parse(msg.content);
            if (parsed?.status === "created" && parsed?.bookingId) {
              createdBookingId = String(parsed.bookingId);
              createdTenantId = parsed.tenantId
                ? String(parsed.tenantId)
                : null;
              break;
            }
          } catch {
            // Ignore non-JSON tool outputs
          }
        }
      }

      const rawInterrupts = (result as any).__interrupt__;
      if (Array.isArray(rawInterrupts) && rawInterrupts.length > 0) {
        this.logger.log(
          `Agent turn paused at HITL interrupt on thread ${scopedThreadId}`
        );
        return {
          thread_id: scopedThreadId,
          status: "interrupted" as const,
          interrupts: rawInterrupts.map((item: any) => item.value),
          reply: "",
        };
      }

      const lastMsg = result.messages[result.messages.length - 1];
      const reply =
        lastMsg instanceof AIMessage && typeof lastMsg.content === "string"
          ? lastMsg.content
          : "";

      this.logger.log(
        `Agent turn completed on thread ${scopedThreadId} (bookingId=${createdBookingId ?? "none"})`
      );

      return {
        thread_id: scopedThreadId,
        status: "completed" as const,
        interrupts: [],
        reply,
        ...(createdBookingId ? { booking_id: createdBookingId } : {}),
        ...(createdTenantId ? { tenant_id: createdTenantId } : {}),
      };
    } catch (err: unknown) {
      if (
        err instanceof BadRequestException ||
        err instanceof UnauthorizedException ||
        err instanceof ForbiddenException ||
        err instanceof ConflictException
      ) {
        throw err;
      }

      this.logger.error(
        `Failed to process agent turn on thread ${scopedThreadId}`,
        err instanceof Error ? err.stack : String(err)
      );
      throw new InternalServerErrorException("Failed to process agent turn");
    }
  }
}