// src/bookings/bookings.dto.ts
import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";



export type ApprovalStatus = "notApplied" | "approved" | "rejected";
export type MaintenanceRequestStatus =
  | "In Progress"
  | "Completed"
  | "Rejected"
  | "Pending"
  | "None";

function toBoolean(value: unknown): unknown {
  if (value === "true" || value === true) return true;
  if (value === "false" || value === false) return false;
  return value;
}

export class CreateBookingDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ownerId!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  ownerfullname!: string;

  @IsEmail()
  @MaxLength(160)
  owneremail!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  tenantId!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  tenantfullname!: string;

  @IsEmail()
  @MaxLength(160)
  tenantemail!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  houseId!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(60)
  houseCode!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  state!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  city!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  street!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  RentPrice!: number;
}

export class UpdateBookingDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  ownerfullname?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  owneremail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  tenantfullname?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  tenantemail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  houseCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  street?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  notification?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  RentPrice?: number;

  @IsOptional()
  @IsIn(["notApplied", "approved", "rejected"])
  approvalStatus?: ApprovalStatus;

  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  contract?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string;
}

export class UpdateBookingHouseCheckedDto {
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  ownerChecked!: boolean;

  @IsIn(["notApplied", "approved", "rejected"])
  approvalStatus!: ApprovalStatus;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  RentPrice!: number;
}

export class CreateBookingMaintReqDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  maintenaceRequest!: string;
}

export class UpdateBookingMaintReqDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  maintenaceRequest?: string;

  @IsOptional()
  @IsIn(["In Progress", "Completed", "Rejected", "Pending", "None"])
  maintenaceRequestStatus?: MaintenanceRequestStatus;
}