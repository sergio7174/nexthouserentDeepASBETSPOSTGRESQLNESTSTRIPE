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
exports.AuthService = void 0;
// src/auth/auth.service.ts
const common_1 = require("@nestjs/common");
const bcrypt = __importStar(require("bcrypt"));
const drizzle_orm_1 = require("drizzle-orm");
const jwt = __importStar(require("jsonwebtoken"));
const database_module_1 = require("../database/database.module");
const schema_1 = require("../database/schema");
const TOKEN_KEY = process.env.JWT_SECRETKEY || process.env.TOKEN_KEY || "dev-secret-change-me";
const ALLOWED_ROLES = new Set(["Admin", "Owner", "Tenant", "None"]);
let AuthService = class AuthService {
    db;
    constructor(db) {
        this.db = db;
    }
    serializeUser(row) {
        return {
            ...row,
            _id: row.id,
        };
    }
    async signUp(dto, file) {
        try {
            if (!(dto.email && dto.password)) {
                return { message: "Email and password not present" };
            }
            const normalizedEmail = String(dto.email).trim().toLowerCase();
            const [emailExists] = await this.db
                .select({ id: schema_1.users.id })
                .from(schema_1.users)
                .where((0, drizzle_orm_1.eq)(schema_1.users.email, normalizedEmail))
                .limit(1);
            if (emailExists) {
                return { message: "Email already exits" };
            }
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(String(dto.password), salt);
            const requestedRole = dto.role;
            const role = typeof requestedRole === "string" && ALLOWED_ROLES.has(requestedRole)
                ? requestedRole
                : "None";
            const imagePath = file?.path || (file?.filename ? `/uploads/${file.filename}` : "");
            const now = new Date();
            const userValues = {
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
                .insert(schema_1.users)
                .values(userValues)
                .returning();
            return {
                newUser: this.serializeUser(createdUser),
                message: "User Register Successfully ..",
            };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unknown error";
            return {
                success: false,
                message: `Register api issue : ${message}`,
                error,
            };
        }
    }
    async login(dto) {
        console.log("Im at auth.service line 101 - login - dto.email: " + dto.email);
        try {
            const email = dto.email;
            const password = dto.password;
            if (!email || !password) {
                return {
                    message: "Invalid Credentials!, Incorrect Password ..",
                };
            }
            const normalizedEmail = String(email).trim().toLowerCase();
            console.log("Im at auth.service line 114 - login - normalizedEmail: " + normalizedEmail);
            const [userRow] = await this.db
                .select()
                .from(schema_1.users)
                .where((0, drizzle_orm_1.eq)(schema_1.users.email, normalizedEmail))
                .limit(1);
            console.log("Im at auth.service line 121 - login - [userRow]: " + [userRow]);
            if (!userRow) {
                return { message: "User does not exists" };
            }
            if (typeof userRow.password !== "string" || !userRow.password) {
                return {
                    message: "Invalid Credentials!, Incorrect Password ..",
                };
            }
            const isMatchedPassword = await bcrypt.compare(String(password), userRow.password);
            if (!isMatchedPassword) {
                return {
                    message: "Invalid Credentials!, Incorrect Password ..",
                };
            }
            const token = jwt.sign({ id: userRow.id }, TOKEN_KEY, {
                expiresIn: "1d",
            });
            console.log("Im at auth.service line 146 - login - token: " + token);
            console.log("Im at auth.service line 147 - login - Login Successful ");
            return {
                user: this.serializeUser(userRow),
                token,
                message: "Login Successful",
            };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unknown error";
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
                .select({ id: schema_1.users.id })
                .from(schema_1.users)
                .where((0, drizzle_orm_1.eq)(schema_1.users.role, "Admin"));
            if (haveAdmin.length > 0) {
                return { data: haveAdmin.length };
            }
            return {
                message: "Register api issue, Admin not found .. !, maybe Not Data in Database.",
                haveAdmin: "false",
            };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unknown error";
            return {
                message: `Register api issue : ${message}`,
                error,
            };
        }
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_DB)),
    __metadata("design:paramtypes", [Object])
], AuthService);
