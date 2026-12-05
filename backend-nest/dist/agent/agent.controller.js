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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentController = exports.AgentTurnRateLimitGuard = void 0;
// src/agent/agent.controller.ts
const common_1 = require("@nestjs/common");
const agent_dto_1 = require("./agent.dto");
const agent_service_1 = require("./agent.service");
let AgentTurnRateLimitGuard = class AgentTurnRateLimitGuard {
    windowMs = 60 * 1000;
    maxRequests = 20;
    hits = new Map();
    canActivate(context) {
        const req = context.switchToHttp().getRequest();
        const ip = req.ip ||
            req.headers["x-forwarded-for"] ||
            "unknown";
        const now = Date.now();
        const validTimestamps = (this.hits.get(ip) ?? []).filter((ts) => now - ts < this.windowMs);
        if (validTimestamps.length >= this.maxRequests) {
            throw new common_1.HttpException({
                message: "Too many agent requests. Please wait a minute and try again.",
            }, common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
        validTimestamps.push(now);
        this.hits.set(ip, validTimestamps);
        return true;
    }
};
exports.AgentTurnRateLimitGuard = AgentTurnRateLimitGuard;
exports.AgentTurnRateLimitGuard = AgentTurnRateLimitGuard = __decorate([
    (0, common_1.Injectable)()
], AgentTurnRateLimitGuard);
let AgentController = class AgentController {
    agentService;
    constructor(agentService) {
        this.agentService = agentService;
    }
    turn(dto, req) {
        return this.agentService.handleTurn(dto, req.auth);
    }
};
exports.AgentController = AgentController;
__decorate([
    (0, common_1.Post)("turn"),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseGuards)(AgentTurnRateLimitGuard),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [agent_dto_1.AgentTurnDto, Object]),
    __metadata("design:returntype", void 0)
], AgentController.prototype, "turn", null);
exports.AgentController = AgentController = __decorate([
    (0, common_1.Controller)("api/agent"),
    __param(0, (0, common_1.Inject)(agent_service_1.AgentService)),
    __metadata("design:paramtypes", [agent_service_1.AgentService])
], AgentController);
