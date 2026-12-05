// src/agent/agent.controller.ts
import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import { AgentTurnDto } from "./agent.dto";
import { AgentAuthContext, AgentService } from "./agent.service";

type RequestWithAuth = Request & {
  auth?: AgentAuthContext;
};

@Injectable()
export class AgentTurnRateLimitGuard implements CanActivate {
  private readonly windowMs = 60 * 1000;
  private readonly maxRequests = 20;
  private readonly hits = new Map<string, number[]>();

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const ip =
      req.ip ||
      (req.headers["x-forwarded-for"] as string | undefined) ||
      "unknown";
    const now = Date.now();
    const validTimestamps = (this.hits.get(ip) ?? []).filter(
      (ts) => now - ts < this.windowMs
    );

    if (validTimestamps.length >= this.maxRequests) {
      throw new HttpException(
        {
          message:
            "Too many agent requests. Please wait a minute and try again.",
        },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    validTimestamps.push(now);
    this.hits.set(ip, validTimestamps);
    return true;
  }
}

@Controller("api/agent")
export class AgentController {
  constructor(
    @Inject(AgentService) private readonly agentService: AgentService
  ) {}

  @Post("turn")
  @HttpCode(HttpStatus.OK)
  @UseGuards(AgentTurnRateLimitGuard)
  turn(@Body() dto: AgentTurnDto, @Req() req: RequestWithAuth) {
    return this.agentService.handleTurn(dto, req.auth);
  }
}