// src/auth/auth.service.ts
import { Inject, Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import * as jwt from "jsonwebtoken";
import { AppDb, DRIZZLE_DB } from "../database/database.module";
import { users } from "../database/schema";
import { AuthUserRole, LoginDto, SignUpDto } from "./auth.dto";

export interface UploadedAuthFile {
  filename: string;
  path?: string;
  originalname?: string;
  mimetype?: string;
  size?: number;
}

type UserSelectRow = typeof users.$inferSelect;
type UserInsertRow = typeof users.$inferInsert;

const TOKEN_KEY =
  process.env.JWT_SECRETKEY || process.env.TOKEN_KEY || "dev-secret-change-me";

const ALLOWED_ROLES = new Set<AuthUserRole>(["Admin", "Owner", "Tenant", "None"]);

@Injectable()
export class AuthService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: AppDb) {}

  private serializeUser(row: UserSelectRow) {
    return {
      ...row,
      _id: row.id,
    };
  }

  async signUp(dto: SignUpDto, file?: UploadedAuthFile) {
    try {
      if (!(dto.email && dto.password)) {
        return { message: "Email and password not present" };
      }

      const normalizedEmail = String(dto.email).trim().toLowerCase();

      const [emailExists] = await this.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      if (emailExists) {
        return { message: "Email already exits" };
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(String(dto.password), salt);

      const requestedRole = dto.role;
      const role: NonNullable<UserInsertRow["role"]> =
        typeof requestedRole === "string" && ALLOWED_ROLES.has(requestedRole)
          ? requestedRole
          : "None";

      const imagePath =
        file?.path || (file?.filename ? `/uploads/${file.filename}` : "");

      const now = new Date();
      const userValues: UserInsertRow = {
        fullName: dto.fullName ? String(dto.fullName) : null,
        email: normalizedEmail,
        password: hashedPassword,
        ide: dto.ide ? String(dto.ide) : null,
        phoneNumber: dto.phoneNumber ? String(dto.phoneNumber) : null,
        role,
        image: imagePath,
        createdAt: now,
        updatedAt: now,
      };

      const [createdUser] = await this.db
        .insert(users)
        .values(userValues)
        .returning();

      return {
        newUser: this.serializeUser(createdUser),
        message: "User Register Successfully ..",
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      return {
        success: false,
        message: `Register api issue : ${message}`,
        error,
      };
    }
  }

  async login(dto: LoginDto) {
    console.log("Im at auth.service line 101 - login - dto.email: "+dto.email)

    try {
      const email = dto.email;
      const password = dto.password;

      if (!email || !password) {
        return {
          message: "Invalid Credentials!, Incorrect Password ..",
        };
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      console.log("Im at auth.service line 114 - login - normalizedEmail: " + normalizedEmail)
      const [userRow] = await this.db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      console.log("Im at auth.service line 121 - login - [userRow]: " + [userRow])
      if (!userRow) {
        return { message: "User does not exists" };
      }

      if (typeof userRow.password !== "string" || !userRow.password) {
        return {
          message: "Invalid Credentials!, Incorrect Password ..",
        };
      }

      const isMatchedPassword = await bcrypt.compare(
        String(password),
        userRow.password
      );

      if (!isMatchedPassword) {
        return {
          message: "Invalid Credentials!, Incorrect Password ..",
        };
      }

      const token = jwt.sign({ id: userRow.id }, TOKEN_KEY, {
        expiresIn: "1d",
      });
      console.log("Im at auth.service line 146 - login - token: " + token)
      console.log("Im at auth.service line 147 - login - Login Successful ")
      return {
        user: this.serializeUser(userRow),
        token,
        message: "Login Successful",
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      return {
        success: false,
        message: `Login api issue : ${message}`,
        error,
      };
    }
  }

  async getOneAdmin() {
    try {
      const haveAdmin = await this.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, "Admin"));

      if (haveAdmin.length > 0) {
        return { data: haveAdmin.length };
      }

      return {
        message:
          "Register api issue, Admin not found .. !, maybe Not Data in Database.",
        haveAdmin: "false",
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      return {
        message: `Register api issue : ${message}`,
        error,
      };
    }
  }
}