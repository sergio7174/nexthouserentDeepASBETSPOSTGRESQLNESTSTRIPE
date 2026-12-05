// src/houses/houses.dto.ts
import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

function toBoolean(value: unknown): unknown {
  if (value === "true" || value === true) return true;
  if (value === "false" || value === false) return false;
  return value;
}

function toStringArray(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // fall through
      }
    }
    return [trimmed];
  }
  return value;
}

export class CreateHouseDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  houseCode!: string;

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

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  booked?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  pincode?: string;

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
  @MaxLength(200)
  landmark?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalRooms?: number;

  @IsOptional()
  @Transform(({ value }) => toStringArray(value))
  @IsArray()
  @IsString({ each: true })
  legalDocuments?: string[];

  @Type(() => Number)
  @IsInt()
  @Min(0)
  RentPrice!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string;
}

export class UpdateHouseDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  houseCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ownerId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  booked?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  pincode?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  street?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  landmark?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalRooms?: number;

  @IsOptional()
  @Transform(({ value }) => toStringArray(value))
  @IsArray()
  @IsString({ each: true })
  legalDocuments?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  RentPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string;
}

export class UpdateHouseBookedDto {
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  booked!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  houseCode?: string;
}

export class DeleteHouseImageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  image!: string;
}