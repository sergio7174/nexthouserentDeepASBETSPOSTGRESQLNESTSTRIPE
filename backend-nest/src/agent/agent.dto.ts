// src/agent/agent.dto.ts
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";

export type AgentDecisionObject = { approved: boolean };
export type AgentDecision = "approve" | "reject" | AgentDecisionObject;

@ValidatorConstraint({ name: "isValidAgentDecision", async: false })
export class IsValidAgentDecisionConstraint
  implements ValidatorConstraintInterface
{
  validate(value: unknown): boolean {
    if (value === undefined) return true;
    if (typeof value === "string") {
      return value === "approve" || value === "reject";
    }
    if (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      typeof (value as { approved?: unknown }).approved === "boolean"
    ) {
      return true;
    }
    return false;
  }

  defaultMessage(): string {
    return 'Invalid decision payload. Expected "approve", "reject", or { approved: boolean }.';
  }
}

export class AgentTurnDto {
  @IsString()
  @IsNotEmpty({ message: "thread_id is required" })
  @MaxLength(120, { message: "thread_id exceeds 120 character limit" })
  thread_id!: string;

  @IsOptional()
  @IsString({ message: "message must be a string" })
  @MaxLength(2000, { message: "message exceeds 2000 character limit" })
  message?: string;

  @IsOptional()
  @Validate(IsValidAgentDecisionConstraint)
  decision?: AgentDecision;

  @IsOptional()
  tenant_id?: string | number;
}

export class ApprovedDecisionPayloadDto {
  @IsBoolean()
  approved!: boolean;
}

export class AgentTurnResponseDto {
  thread_id!: string;
  status!: "interrupted" | "completed";
  interrupts!: unknown[];
  reply!: string;
  booking_id?: string;
  tenant_id?: string;
}

export class AgentDecisionInputDto {
  @IsOptional()
  @IsIn(["approve", "reject"])
  @IsObject()
  decision?: unknown;
}