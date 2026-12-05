// src/auth/auth.dto.ts
import { IsIn, IsOptional, IsString } from "class-validator";

export type AuthUserRole = "Admin" | "Owner" | "Tenant" | "None";

export class SignUpDto {
  @IsOptional()
  @IsString()
  fullName?: string | null;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsString()
  ide?: string | null;

  @IsOptional()
  @IsString()
  phoneNumber?: string | null;

  @IsOptional()
  @IsIn(["Admin", "Owner", "Tenant", "None"])
  role?: AuthUserRole;
}

export class LoginDto {
  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  password?: string;
}