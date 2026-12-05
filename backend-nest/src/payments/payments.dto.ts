// src/payments/payments.dto.ts
import { IsNotEmpty, IsOptional, IsString, Matches } from "class-validator";

export class CreateCheckoutSessionDto {
  @IsNotEmpty()
  @IsString()
  @Matches(/^[1-9]\d*$/, {
    message: "bookingId must be a valid positive integer",
  })
  bookingId!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  productName?: string;

  @IsOptional()
  @IsString()
  successUrl?: string;

  @IsOptional()
  @IsString()
  cancelUrl?: string;
}