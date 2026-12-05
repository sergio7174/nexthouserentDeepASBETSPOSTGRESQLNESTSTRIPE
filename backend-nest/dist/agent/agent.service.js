"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AgentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentService = void 0;
// src/agent/agent.service.ts
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const drizzle_orm_1 = require("drizzle-orm");
const zod_1 = require("zod");
const tools_1 = require("@langchain/core/tools");
const messages_1 = require("@langchain/core/messages");
const openai_1 = require("@langchain/openai");
const langgraph_1 = require("@langchain/langgraph");
const prebuilt_1 = require("@langchain/langgraph/prebuilt");
const database_module_1 = require("../database/database.module");
const schema_1 = require("../database/schema");
const AgentState = langgraph_1.Annotation.Root({
    messages: (0, langgraph_1.Annotation)({
        reducer: (left, right) => left.concat(right),
        default: () => [],
    }),
});
let AgentService = AgentService_1 = class AgentService {
    db;
    configService;
    logger = new common_1.Logger(AgentService_1.name);
    graph;
    constructor(db, configService) {
        this.db = db;
        this.configService = configService;
        const openRouterApiKey = this.configService.get("OPENROUTER_API_KEY") ||
            process.env.OPENROUTER_API_KEY;
        this.logger.log(`OpenRouter API key configured: ${Boolean(openRouterApiKey)}`);
        if (!openRouterApiKey) {
            throw new Error("OPENROUTER_API_KEY is required to initialize the rental agent.");
        }
        const modelName = this.configService.get("OPENROUTER_MODEL") ||
            process.env.OPENROUTER_MODEL ||
            "meta-llama/llama-3.3-70b-instruct";
        const listHousesTool = (0, tools_1.tool)(async ({ limit = 5 }) => {
            const rows = await this.db
                .select({
                id: schema_1.houses.id,
                houseCode: schema_1.houses.houseCode,
                city: schema_1.houses.city,
                state: schema_1.houses.state,
                RentPrice: schema_1.houses.RentPrice,
                booked: schema_1.houses.booked,
            })
                .from(schema_1.houses)
                .limit(limit);
            return JSON.stringify(rows);
        }, {
            name: "list_houses",
            description: "List available rental houses from PostgreSQL.",
            schema: zod_1.z.object({
                limit: zod_1.z.number().int().min(1).max(25).optional().default(5),
            }),
        });
        const createBookingTool = (0, tools_1.tool)(async (args, config) => {
            const effectiveTenantId = config?.configurable?.tenant_id ??
                args.tenant_id;
            const decision = (0, langgraph_1.interrupt)({
                action: "create_booking",
                args: {
                    ...args,
                    tenant_id: effectiveTenantId,
                },
            });
            const approved = decision === "approve" ||
                (typeof decision === "object" &&
                    decision !== null &&
                    decision.approved === true);
            if (!approved) {
                return JSON.stringify({
                    status: "rejected",
                    message: "Booking creation was rejected by the user; no database record was created.",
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
            const hasValidDates = !Number.isNaN(checkIn.getTime()) && !Number.isNaN(checkOut.getTime());
            const rentalDays = hasValidDates
                ? Math.max(0, Math.round((checkOut.getTime() - checkIn.getTime()) /
                    (1000 * 60 * 60 * 24)))
                : 0;
            const nightlyRate = Number(houseDoc.RentPrice ?? 0);
            const totalAmount = Math.round(nightlyRate * Math.max(1, rentalDays));
            const tenantInfo = await this.resolveTenantInfo(effectiveTenantId);
            const now = new Date();
            const bookingValues = {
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
                notification: `Stay ${args.check_in_date} to ${args.check_out_date}`.slice(0, 100),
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
                .insert(schema_1.bookingDetails)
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
        }, {
            name: "create_booking",
            description: "Create a house booking in PostgreSQL after human approval using a house ID or houseCode.",
            schema: zod_1.z.object({
                house_id: zod_1.z
                    .string()
                    .describe("House integer ID or houseCode such as ARTPTO05"),
                tenant_id: zod_1.z
                    .string()
                    .optional()
                    .default("unknown")
                    .describe("Tenant User integer ID if provided, otherwise 'unknown'"),
                check_in_date: zod_1.z
                    .string()
                    .describe("Check-in date in YYYY-MM-DD format"),
                check_out_date: zod_1.z
                    .string()
                    .describe("Check-out date in YYYY-MM-DD format"),
            }),
        });
        const tools = [listHousesTool, createBookingTool];
        const toolNode = new prebuilt_1.ToolNode(tools);
        const llm = new openai_1.ChatOpenAI({
            model: modelName,
            temperature: 0,
            maxTokens: 512,
            apiKey: openRouterApiKey,
            configuration: {
                baseURL: "https://openrouter.ai/api/v1",
            },
        }).bindTools(tools);
        const callModel = async (state) => {
            const systemPrompt = new messages_1.SystemMessage("You are a concise rental assistant. Use list_houses for lookups and create_booking when asked to book a house.");
            const response = await llm.invoke([systemPrompt, ...state.messages]);
            return { messages: [response] };
        };
        this.graph = new langgraph_1.StateGraph(AgentState)
            .addNode("agent", callModel)
            .addNode("tools", toolNode)
            .addEdge(langgraph_1.START, "agent")
            .addConditionalEdges("agent", prebuilt_1.toolsCondition, {
            tools: "tools",
            [langgraph_1.END]: langgraph_1.END,
        })
            .addEdge("tools", "agent")
            .compile({ checkpointer: new langgraph_1.MemorySaver() });
    }
    parsePositiveIntId(rawId) {
        if (typeof rawId === "number") {
            return Number.isSafeInteger(rawId) && rawId > 0 ? rawId : null;
        }
        if (typeof rawId === "string") {
            const trimmed = rawId.trim();
            if (!/^\d+$/.test(trimmed))
                return null;
            const parsed = Number(trimmed);
            return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
        }
        return null;
    }
    async findHouseByIdOrCode(houseIdentifier) {
        const numericId = this.parsePositiveIntId(houseIdentifier);
        if (numericId !== null) {
            const [byId] = await this.db
                .select()
                .from(schema_1.houses)
                .where((0, drizzle_orm_1.eq)(schema_1.houses.id, numericId))
                .limit(1);
            if (byId)
                return byId;
        }
        const [byCode] = await this.db
            .select()
            .from(schema_1.houses)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.houseCode, houseIdentifier.trim()))
            .limit(1);
        return byCode ?? null;
    }
    async resolveTenantInfo(rawTenantId) {
        const parsedProvidedId = this.parsePositiveIntId(rawTenantId);
        if (parsedProvidedId !== null) {
            const [userById] = await this.db
                .select()
                .from(schema_1.users)
                .where((0, drizzle_orm_1.eq)(schema_1.users.id, parsedProvidedId))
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
        const defaultTenantId = this.parsePositiveIntId(this.configService.get("DEFAULT_TENANT_ID") ||
            process.env.DEFAULT_TENANT_ID);
        if (defaultTenantId !== null) {
            const [defaultUser] = await this.db
                .select()
                .from(schema_1.users)
                .where((0, drizzle_orm_1.eq)(schema_1.users.id, defaultTenantId))
                .limit(1);
            return {
                tenantId: defaultUser ? defaultUser.id : defaultTenantId,
                tenantfullname: defaultUser?.fullName || "Tenant",
                tenantemail: defaultUser?.email || "tenant@example.com",
            };
        }
        const [fallbackUser] = await this.db.select().from(schema_1.users).limit(1);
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
    async handleTurn(dto, auth) {
        const decision = dto.decision;
        const trimmedMessage = typeof dto.message === "string" ? dto.message.trim() : "";
        if (decision === undefined && trimmedMessage.length === 0) {
            throw new common_1.BadRequestException("message is required when decision is not provided");
        }
        if (dto.tenant_id !== undefined &&
            typeof dto.tenant_id !== "string" &&
            typeof dto.tenant_id !== "number") {
            throw new common_1.BadRequestException("tenant_id must be a string or number");
        }
        let verifiedTenantId;
        const authTenantNum = this.parsePositiveIntId(auth?.tenantId);
        const bodyTenantNum = this.parsePositiveIntId(dto.tenant_id);
        if (authTenantNum !== null) {
            verifiedTenantId = String(authTenantNum);
        }
        else if (bodyTenantNum !== null) {
            verifiedTenantId = String(bodyTenantNum);
        }
        else {
            const resolved = await this.resolveTenantInfo();
            verifiedTenantId = resolved.tenantId
                ? String(resolved.tenantId)
                : undefined;
        }
        if (!verifiedTenantId) {
            this.logger.warn("Rejected agent turn due to missing tenant context");
            throw new common_1.UnauthorizedException("Authenticated tenant context required");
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
                const snapshot = await this.graph.getState(config);
                const checkpointTenantId = snapshot?.configurable?.tenant_id;
                if (!snapshot?.tasks || snapshot.tasks.length === 0) {
                    this.logger.warn(`Rejected HITL resume: no active interrupted task on thread ${scopedThreadId}`);
                    throw new common_1.ConflictException("No interrupted workflow found for this thread to resume");
                }
                if (checkpointTenantId && checkpointTenantId !== verifiedTenantId) {
                    this.logger.warn(`Rejected HITL resume: cross-tenant mismatch on thread ${scopedThreadId}`);
                    throw new common_1.ForbiddenException("Forbidden: thread belongs to another tenant");
                }
            }
            const result = decision !== undefined
                ? await this.graph.invoke(new langgraph_1.Command({ resume: decision }), config)
                : await this.graph.invoke({ messages: [new messages_1.HumanMessage(trimmedMessage)] }, config);
            let createdBookingId = null;
            let createdTenantId = null;
            for (let i = result.messages.length - 1; i >= 0; i--) {
                const msg = result.messages[i];
                if (msg instanceof messages_1.ToolMessage && typeof msg.content === "string") {
                    try {
                        const parsed = JSON.parse(msg.content);
                        if (parsed?.status === "created" && parsed?.bookingId) {
                            createdBookingId = String(parsed.bookingId);
                            createdTenantId = parsed.tenantId
                                ? String(parsed.tenantId)
                                : null;
                            break;
                        }
                    }
                    catch {
                        // Ignore non-JSON tool outputs
                    }
                }
            }
            const rawInterrupts = result.__interrupt__;
            if (Array.isArray(rawInterrupts) && rawInterrupts.length > 0) {
                this.logger.log(`Agent turn paused at HITL interrupt on thread ${scopedThreadId}`);
                return {
                    thread_id: scopedThreadId,
                    status: "interrupted",
                    interrupts: rawInterrupts.map((item) => item.value),
                    reply: "",
                };
            }
            const lastMsg = result.messages[result.messages.length - 1];
            const reply = lastMsg instanceof messages_1.AIMessage && typeof lastMsg.content === "string"
                ? lastMsg.content
                : "";
            this.logger.log(`Agent turn completed on thread ${scopedThreadId} (bookingId=${createdBookingId ?? "none"})`);
            return {
                thread_id: scopedThreadId,
                status: "completed",
                interrupts: [],
                reply,
                ...(createdBookingId ? { booking_id: createdBookingId } : {}),
                ...(createdTenantId ? { tenant_id: createdTenantId } : {}),
            };
        }
        catch (err) {
            if (err instanceof common_1.BadRequestException ||
                err instanceof common_1.UnauthorizedException ||
                err instanceof common_1.ForbiddenException ||
                err instanceof common_1.ConflictException) {
                throw err;
            }
            this.logger.error(`Failed to process agent turn on thread ${scopedThreadId}`, err instanceof Error ? err.stack : String(err));
            throw new common_1.InternalServerErrorException("Failed to process agent turn");
        }
    }
};
exports.AgentService = AgentService;
exports.AgentService = AgentService = AgentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_DB)),
    __param(1, (0, common_1.Inject)(config_1.ConfigService)),
    __metadata("design:paramtypes", [Object, config_1.ConfigService])
], AgentService);
