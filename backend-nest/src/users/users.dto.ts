// src/users/users.dto.ts
import { IsIn, IsOptional, IsString, MinLength } from "class-validator";

export type UserRole = "Admin" | "Owner" | "Tenant" | "None";

export class DeleteUserImageDto {
  @IsString()
  @MinLength(1)
  image!: string;
}

export class UpdateUserDto {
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
  role?: UserRole;

  @IsOptional()
  @IsString()
  image?: string;
}

export class UpdatePasswordDto {
  @IsString()
  @MinLength(1)
  password!: string;
}