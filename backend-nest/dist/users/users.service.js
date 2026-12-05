"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
// src/users/users.service.ts
const common_1 = require("@nestjs/common");
const bcrypt = __importStar(require("bcrypt"));
const drizzle_orm_1 = require("drizzle-orm");
const fs = __importStar(require("fs"));
const database_module_1 = require("../database/database.module");
const schema_1 = require("../database/schema");
const ALLOWED_ROLES = new Set(["Admin", "Owner", "Tenant", "None"]);
let UsersService = class UsersService {
    db;
    constructor(db) {
        this.db = db;
    }
    parsePositiveIntId(rawId) {
        const str = String(rawId).trim();
        if (!/^\d+$/.test(str)) {
            throw new common_1.BadRequestException("Invalid user id");
        }
        const parsed = Number(str);
        if (!Number.isSafeInteger(parsed) || parsed <= 0) {
            throw new common_1.BadRequestException("Invalid user id");
        }
        return parsed;
    }
    buildUpdatePayload(dto, file) {
        const updatePayload = {
            updatedAt: new Date(),
        };
        if (dto.fullName !== undefined)
            updatePayload.fullName = dto.fullName;
        if (dto.email !== undefined) {
            updatePayload.email = String(dto.email).trim().toLowerCase();
        }
        if (dto.password !== undefined)
            updatePayload.password = dto.password;
        if (dto.ide !== undefined)
            updatePayload.ide = dto.ide;
        if (dto.phoneNumber !== undefined) {
            updatePayload.phoneNumber = dto.phoneNumber;
        }
        if (typeof dto.role === "string" && ALLOWED_ROLES.has(dto.role)) {
            updatePayload.role = dto.role;
        }
        if (file?.path) {
            updatePayload.image = file.path;
        }
        else if (file?.filename) {
            updatePayload.image = `/uploads/${file.filename}`;
        }
        else if (dto.image !== undefined) {
            updatePayload.image = dto.image;
        }
        return updatePayload;
    }
    async deleteImage(dto) {
        const filePath = dto.image?.trim();
        if (!filePath) {
            throw new common_1.BadRequestException("Image path is required");
        }
        try {
            await fs.promises.unlink(filePath);
            return { message: "File deleted successfully" };
        }
        catch (err) {
            const code = err?.code;
            if (code === "ENOENT") {
                return { message: "File not found" };
            }
            return { message: "Error deleting file", error: err };
        }
    }
    async getAllUsers() {
        const allusers = await this.db
            .select()
            .from(schema_1.users)
            .orderBy((0, drizzle_orm_1.desc)(schema_1.users.updatedAt))
            .limit(12);
        return {
            success: true,
            data: allusers,
        };
    }
    async getUserEmailCheck(uemail) {
        if (typeof uemail !== "string" || !uemail.trim()) {
            throw new common_1.BadRequestException("Invalid email");
        }
        return this.db
            .select()
            .from(schema_1.users)
            .where((0, drizzle_orm_1.eq)(schema_1.users.email, uemail.trim().toLowerCase()));
    }
    async getUserById(rawUserId) {
        const userId = this.parsePositiveIntId(rawUserId);
        const [data] = await this.db
            .select()
            .from(schema_1.users)
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, userId))
            .limit(1);
        return data ?? null;
    }
    async updateUserById(rawUserId, dto) {
        const userId = this.parsePositiveIntId(rawUserId);
        const updatePayload = this.buildUpdatePayload(dto);
        const [updated] = await this.db
            .update(schema_1.users)
            .set(updatePayload)
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, userId))
            .returning();
        if (!updated) {
            throw new common_1.UnauthorizedException({
                message: "Booking Not updated successfully",
            });
        }
        return {
            message: "Booking updated successfully",
            data: updated,
        };
    }
    async updateUserByIdNewImage(rawUserId, dto, file) {
        const userId = this.parsePositiveIntId(rawUserId);
        const updatePayload = this.buildUpdatePayload(dto, file);
        const [updated] = await this.db
            .update(schema_1.users)
            .set(updatePayload)
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, userId))
            .returning();
        if (!updated) {
            throw new common_1.UnauthorizedException({
                message: "User Not updated successfully",
            });
        }
        return {
            message: "User updated successfully",
            data: updated,
        };
    }
    async updatePassword(rawId, dto) {
        const userId = this.parsePositiveIntId(rawId);
        if (!dto.password || typeof dto.password !== "string") {
            throw new common_1.BadRequestException("Password is required");
        }
        try {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(dto.password, salt);
            const [updatedUserPassword] = await this.db
                .update(schema_1.users)
                .set({
                password: hashedPassword,
                updatedAt: new Date(),
            })
                .where((0, drizzle_orm_1.eq)(schema_1.users.id, userId))
                .returning();
            if (!updatedUserPassword) {
                throw new common_1.UnauthorizedException({
                    message: "Password Not updated successfully",
                });
            }
            return {
                message: "Password updated successfully",
                updatedUserPassword,
            };
        }
        catch (error) {
            if (error instanceof common_1.UnauthorizedException) {
                throw error;
            }
            throw new common_1.InternalServerErrorException("Error updating password");
        }
    }
    async getProfileData(rawUserId) {
        const userId = this.parsePositiveIntId(rawUserId);
        const [data] = await this.db
            .select()
            .from(schema_1.users)
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, userId))
            .limit(1);
        return data ?? null;
    }
    async deleteUser(rawId) {
        const userId = this.parsePositiveIntId(rawId);
        await this.db.delete(schema_1.users).where((0, drizzle_orm_1.eq)(schema_1.users.id, userId));
        return { message: "House Deleted Successfully" };
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_DB)),
    __metadata("design:paramtypes", [Object])
], UsersService);
