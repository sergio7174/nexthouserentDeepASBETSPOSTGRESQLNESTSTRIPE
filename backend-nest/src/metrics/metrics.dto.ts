// src/metrics/metrics.dto.ts
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, Max, Min } from "class-validator";

export type MaintenanceQueryStatus =
  | "Pending"
  | "In Progress"
  | "Completed"
  | "All";

export class ListMetricsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 12;
}

export class MaintenanceMetricsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsIn(["Pending", "In Progress", "Completed", "All"])
  status?: MaintenanceQueryStatus;
}