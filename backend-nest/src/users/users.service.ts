// src/users/users.service.ts
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { desc, eq } from "drizzle-orm";
import * as fs from "fs";
import { AppDb, DRIZZLE_DB } from "../database/database.module";
import { users } from "../database/schema";
import {
  DeleteUserImageDto,
  UpdatePasswordDto,
  UpdateUserDto,
  UserRole,
} from "./users.dto";

export interface UploadedUserFile {
  filename: string;
  path?: string;
  originalname?: string;
  mimetype?: string;
  size?: number;
}

type UserInsertRow = typeof users.$inferInsert;

const ALLOWED_ROLES = new Set<UserRole>(["Admin", "Owner", "Tenant", "None"]);

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: AppDb) {}

  private parsePositiveIntId(rawId: string): number {
    const str = String(rawId).trim();
    if (!/^\d+$/.test(str)) {
      throw new BadRequestException("Invalid user id");
    }
    const parsed = Number(str);
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new BadRequestException("Invalid user id");
    }
    return parsed;
  }

  private buildUpdatePayload(
    dto: UpdateUserDto,
    file?: UploadedUserFile
  ): Partial<UserInsertRow> {
    const updatePayload: Partial<UserInsertRow> = {
      updatedAt: new Date(),
    };

    if (dto.fullName !== undefined) updatePayload.fullName = dto.fullName;
    if (dto.email !== undefined) {
      updatePayload.email = String(dto.email).trim().toLowerCase();
    }
    if (dto.password !== undefined) updatePayload.password = dto.password;
    if (dto.ide !== undefined) updatePayload.ide = dto.ide;
    if (dto.phoneNumber !== undefined) {
      updatePayload.phoneNumber = dto.phoneNumber;
    }
    if (typeof dto.role === "string" && ALLOWED_ROLES.has(dto.role)) {
      updatePayload.role = dto.role;
    }
    if (file?.path) {
      updatePayload.image = file.path;
    } else if (file?.filename) {
      updatePayload.image = `/uploads/${file.filename}`;
    } else if (dto.image !== undefined) {
      updatePayload.image = dto.image;
    }

    return updatePayload;
  }

  async deleteImage(dto: DeleteUserImageDto) {
    const filePath = dto.image?.trim();
    if (!filePath) {
      throw new BadRequestException("Image path is required");
    }

    try {
      await fs.promises.unlink(filePath);
      return { message: "File deleted successfully" };
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "ENOENT") {
        return { message: "File not found" };
      }
      return { message: "Error deleting file", error: err };
    }
  }

  async getAllUsers() {
    const allusers = await this.db
      .select()
      .from(users)
      .orderBy(desc(users.updatedAt))
      .limit(12);

    return {
      success: true,
      data: allusers,
    };
  }

  async getUserEmailCheck(uemail: string) {
    if (typeof uemail !== "string" || !uemail.trim()) {
      throw new BadRequestException("Invalid email");
    }

    return this.db
      .select()
      .from(users)
      .where(eq(users.email, uemail.trim().toLowerCase()));
  }

  async getUserById(rawUserId: string) {
    const userId = this.parsePositiveIntId(rawUserId);

    const [data] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return data ?? null;
  }

  async updateUserById(rawUserId: string, dto: UpdateUserDto) {
    const userId = this.parsePositiveIntId(rawUserId);
    const updatePayload = this.buildUpdatePayload(dto);

    const [updated] = await this.db
      .update(users)
      .set(updatePayload)
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new UnauthorizedException({
        message: "Booking Not updated successfully",
      });
    }

    return {
      message: "Booking updated successfully",
      data: updated,
    };
  }

  async updateUserByIdNewImage(
    rawUserId: string,
    dto: UpdateUserDto,
    file?: UploadedUserFile
  ) {
    const userId = this.parsePositiveIntId(rawUserId);
    const updatePayload = this.buildUpdatePayload(dto, file);

    const [updated] = await this.db
      .update(users)
      .set(updatePayload)
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new UnauthorizedException({
        message: "User Not updated successfully",
      });
    }

    return {
      message: "User updated successfully",
      data: updated,
    };
  }

  async updatePassword(rawId: string, dto: UpdatePasswordDto) {
    const userId = this.parsePositiveIntId(rawId);

    if (!dto.password || typeof dto.password !== "string") {
      throw new BadRequestException("Password is required");
    }

    try {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(dto.password, salt);

      const [updatedUserPassword] = await this.db
        .update(users)
        .set({
          password: hashedPassword,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();

      if (!updatedUserPassword) {
        throw new UnauthorizedException({
          message: "Password Not updated successfully",
        });
      }

      return {
        message: "Password updated successfully",
        updatedUserPassword,
      };
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new InternalServerErrorException("Error updating password");
    }
  }

  async getProfileData(rawUserId: string) {
    const userId = this.parsePositiveIntId(rawUserId);

    const [data] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return data ?? null;
  }

  async deleteUser(rawId: string) {
    const userId = this.parsePositiveIntId(rawId);

    await this.db.delete(users).where(eq(users.id, userId));

    return { message: "House Deleted Successfully" };
  }
}