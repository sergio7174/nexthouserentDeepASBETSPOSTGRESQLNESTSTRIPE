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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentDecisionInputDto = exports.AgentTurnResponseDto = exports.ApprovedDecisionPayloadDto = exports.AgentTurnDto = exports.IsValidAgentDecisionConstraint = void 0;
// src/agent/agent.dto.ts
const class_validator_1 = require("class-validator");
let IsValidAgentDecisionConstraint = class IsValidAgentDecisionConstraint {
    validate(value) {
        if (value === undefined)
            return true;
        if (typeof value === "string") {
            return value === "approve" || value === "reject";
        }
        if (typeof value === "object" &&
            value !== null &&
            !Array.isArray(value) &&
            typeof value.approved === "boolean") {
            return true;
        }
        return false;
    }
    defaultMessage() {
        return 'Invalid decision payload. Expected "approve", "reject", or { approved: boolean }.';
    }
};
exports.IsValidAgentDecisionConstraint = IsValidAgentDecisionConstraint;
exports.IsValidAgentDecisionConstraint = IsValidAgentDecisionConstraint = __decorate([
    (0, class_validator_1.ValidatorConstraint)({ name: "isValidAgentDecision", async: false })
], IsValidAgentDecisionConstraint);
class AgentTurnDto {
    thread_id;
    message;
    decision;
    tenant_id;
}
exports.AgentTurnDto = AgentTurnDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: "thread_id is required" }),
    (0, class_validator_1.MaxLength)(120, { message: "thread_id exceeds 120 character limit" }),
    __metadata("design:type", String)
], AgentTurnDto.prototype, "thread_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: "message must be a string" }),
    (0, class_validator_1.MaxLength)(2000, { message: "message exceeds 2000 character limit" }),
    __metadata("design:type", String)
], AgentTurnDto.prototype, "message", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Validate)(IsValidAgentDecisionConstraint),
    __metadata("design:type", Object)
], AgentTurnDto.prototype, "decision", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], AgentTurnDto.prototype, "tenant_id", void 0);
class ApprovedDecisionPayloadDto {
    approved;
}
exports.ApprovedDecisionPayloadDto = ApprovedDecisionPayloadDto;
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ApprovedDecisionPayloadDto.prototype, "approved", void 0);
class AgentTurnResponseDto {
    thread_id;
    status;
    interrupts;
    reply;
    booking_id;
    tenant_id;
}
exports.AgentTurnResponseDto = AgentTurnResponseDto;
class AgentDecisionInputDto {
    decision;
}
exports.AgentDecisionInputDto = AgentDecisionInputDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(["approve", "reject"]),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], AgentDecisionInputDto.prototype, "decision", void 0);
