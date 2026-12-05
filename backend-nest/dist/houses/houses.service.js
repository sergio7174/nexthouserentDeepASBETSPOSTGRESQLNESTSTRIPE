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
exports.HousesService = void 0;
// src/houses/houses.service.ts
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const database_module_1 = require("../database/database.module");
const schema_1 = require("../database/schema");
function normalizeStringArray(value, fallback = []) {
    if (Array.isArray(value)) {
        return value.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed)
            return fallback;
        if (trimmed.startsWith("[")) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                    return parsed.map((item) => String(item).trim()).filter(Boolean);
                }
            }
            catch {
                // Fall back to comma-split if not valid JSON
            }
        }
        return trimmed
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
    }
    return fallback;
}
let HousesService = class HousesService {
    db;
    constructor(db) {
        this.db = db;
    }
    parsePositiveInt(rawId, label = "ID") {
        const trimmed = String(rawId).trim();
        if (!/^\d+$/.test(trimmed)) {
            throw new common_1.BadRequestException(`Invalid positive integer ${label}.`);
        }
        const parsed = Number(trimmed);
        if (!Number.isSafeInteger(parsed) || parsed <= 0) {
            throw new common_1.BadRequestException(`Invalid positive integer ${label}.`);
        }
        return parsed;
    }
    serializeHouse(row) {
        return {
            ...row,
            _id: row.id,
        };
    }
    async createHouse(dto, file) {
        const [existing] = await this.db
            .select({ id: schema_1.houses.id })
            .from(schema_1.houses)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.houseCode, dto.houseCode.trim()))
            .limit(1);
        if (existing) {
            throw new common_1.ConflictException("houseCode already exists");
        }
        const now = new Date();
        const imagePath = file?.path ||
            (file?.filename ? `/uploads/${file.filename}` : null) ||
            dto.image?.trim() ||
            "/uploads/default-house.jpg";
        const values = {
            houseCode: dto.houseCode.trim(),
            ownerId: dto.ownerId,
            ownerfullname: dto.ownerfullname.trim(),
            owneremail: dto.owneremail.trim().toLowerCase(),
            description: dto.description?.trim() ?? "",
            booked: dto.booked ?? false,
            pincode: dto.pincode?.trim() ?? "",
            state: dto.state.trim(),
            city: dto.city.trim(),
            street: dto.street.trim(),
            landmark: dto.landmark?.trim() ?? "",
            totalRooms: dto.totalRooms ?? 1,
            legalDocuments: normalizeStringArray(dto.legalDocuments, []),
            RentPrice: dto.RentPrice,
            image: imagePath,
            createdAt: now,
            updatedAt: now,
        };
        const [created] = await this.db.insert(schema_1.houses).values(values).returning();
        return {
            NewHouse: this.serializeHouse(created),
            message: "House Created Successfully ..",
        };
    }
    async deleteImage(dto) {
        const uploadsRoot = path.resolve(process.cwd(), "uploads");
        const relativeTarget = dto.image.replace(/^\/+/, "");
        const resolvedTarget = path.resolve(process.cwd(), relativeTarget);
        if (!resolvedTarget.startsWith(uploadsRoot + path.sep) &&
            resolvedTarget !== uploadsRoot) {
            throw new common_1.BadRequestException("Invalid image path");
        }
        try {
            await fs.promises.unlink(resolvedTarget);
            return { message: "File deleted successfully" };
        }
        catch (err) {
            const code = err?.code;
            if (code === "ENOENT") {
                throw new common_1.NotFoundException("File not found");
            }
            throw err;
        }
    }
    async listAllHouses() {
        const rows = await this.db
            .select()
            .from(schema_1.houses)
            .orderBy((0, drizzle_orm_1.desc)(schema_1.houses.createdAt))
            .limit(12);
        return {
            success: true,
            data: rows.map((row) => this.serializeHouse(row)),
        };
    }
    async listAllHousesByOwnerId(rawOwnerId) {
        const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");
        const rows = await this.db
            .select()
            .from(schema_1.houses)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.ownerId, ownerId))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.houses.createdAt))
            .limit(12);
        const resultHouses = rows.map((row) => this.serializeHouse(row));
        return {
            message: "All Houses fetched successfully for owner Id",
            total: resultHouses.length,
            houses: resultHouses,
        };
    }
    async listAllHousesBookedFalse() {
        const rows = await this.db
            .select()
            .from(schema_1.houses)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.booked, false))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.houses.createdAt))
            .limit(12);
        const resultHouses = rows.map((row) => this.serializeHouse(row));
        return {
            message: "All Houses fetched successfully",
            total: resultHouses.length,
            houses: resultHouses,
        };
    }
    async listAllHousesByOwnerBookedFalse(rawOwnerId) {
        const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");
        const rows = await this.db
            .select()
            .from(schema_1.houses)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.houses.ownerId, ownerId), (0, drizzle_orm_1.eq)(schema_1.houses.booked, false)))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.houses.createdAt))
            .limit(12);
        const availableHousesRaw = rows.map((row) => this.serializeHouse(row));
        return {
            message: "All Houses fetched successfully for owner and booked: false",
            total: availableHousesRaw.length,
            availableHousesRaw,
        };
    }
    async listAllHousesByOwnerBookedTrue(rawOwnerId) {
        const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");
        const rows = await this.db
            .select()
            .from(schema_1.houses)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.houses.ownerId, ownerId), (0, drizzle_orm_1.eq)(schema_1.houses.booked, true)))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.houses.createdAt))
            .limit(12);
        const resultHouses = rows.map((row) => this.serializeHouse(row));
        return {
            message: "Houses fetched successfully for owner and booked: true",
            total: resultHouses.length,
            houses: resultHouses,
        };
    }
    async getSingleHouse(rawId) {
        const id = this.parsePositiveInt(rawId, "house ID");
        const [row] = await this.db
            .select()
            .from(schema_1.houses)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.id, id))
            .limit(1);
        if (!row) {
            throw new common_1.NotFoundException("House not found");
        }
        return {
            message: "Single House Fetched Successfully",
            house: this.serializeHouse(row),
        };
    }
    async deleteHouse(rawId) {
        const id = this.parsePositiveInt(rawId, "house ID");
        const [housedeleted] = await this.db
            .delete(schema_1.houses)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.id, id))
            .returning();
        if (!housedeleted) {
            throw new common_1.NotFoundException("House not found");
        }
        return { message: "House Deleted Successfully" };
    }
    async updateHouse(rawId, dto, file) {
        const id = this.parsePositiveInt(rawId, "house ID");
        const uploadedImage = file?.path || (file?.filename ? `/uploads/${file.filename}` : undefined);
        const patchData = {
            ...dto,
            ...(dto.houseCode !== undefined ? { houseCode: dto.houseCode.trim() } : {}),
            ...(dto.description !== undefined
                ? { description: dto.description.trim() }
                : {}),
            ...(dto.pincode !== undefined ? { pincode: dto.pincode.trim() } : {}),
            ...(dto.state !== undefined ? { state: dto.state.trim() } : {}),
            ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
            ...(dto.street !== undefined ? { street: dto.street.trim() } : {}),
            ...(dto.landmark !== undefined ? { landmark: dto.landmark.trim() } : {}),
            ...(dto.legalDocuments !== undefined
                ? { legalDocuments: normalizeStringArray(dto.legalDocuments, []) }
                : {}),
            ...(uploadedImage ? { image: uploadedImage } : {}),
            updatedAt: new Date(),
        };
        const [updatedRow] = await this.db
            .update(schema_1.houses)
            .set(patchData)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.id, id))
            .returning();
        if (!updatedRow) {
            throw new common_1.NotFoundException("House not found");
        }
        return {
            message: "House updated successfully",
            updatedHouse: this.serializeHouse(updatedRow),
        };
    }
    async updateHouseBooked(rawId, dto) {
        const id = this.parsePositiveInt(rawId, "house ID");
        const [updatedRow] = await this.db
            .update(schema_1.houses)
            .set({
            booked: dto.booked,
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.houses.id, id))
            .returning();
        if (!updatedRow) {
            throw new common_1.NotFoundException("House not found");
        }
        return {
            message: "House updated successfully",
            updatedHousebooked: this.serializeHouse(updatedRow),
        };
    }
    async updateHouseOldImage(rawId, dto) {
        const id = this.parsePositiveInt(rawId, "house ID");
        const patchData = {
            ...dto,
            ...(dto.houseCode !== undefined ? { houseCode: dto.houseCode.trim() } : {}),
            ...(dto.description !== undefined
                ? { description: dto.description.trim() }
                : {}),
            ...(dto.pincode !== undefined ? { pincode: dto.pincode.trim() } : {}),
            ...(dto.state !== undefined ? { state: dto.state.trim() } : {}),
            ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
            ...(dto.street !== undefined ? { street: dto.street.trim() } : {}),
            ...(dto.landmark !== undefined ? { landmark: dto.landmark.trim() } : {}),
            ...(dto.legalDocuments !== undefined
                ? { legalDocuments: normalizeStringArray(dto.legalDocuments, []) }
                : {}),
            updatedAt: new Date(),
        };
        const [updatedRow] = await this.db
            .update(schema_1.houses)
            .set(patchData)
            .where((0, drizzle_orm_1.eq)(schema_1.houses.id, id))
            .returning();
        if (!updatedRow) {
            throw new common_1.NotFoundException("House not found");
        }
        return {
            message: "House updated successfully",
            updatedHouse: this.serializeHouse(updatedRow),
        };
    }
};
exports.HousesService = HousesService;
exports.HousesService = HousesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_DB)),
    __metadata("design:paramtypes", [Object])
], HousesService);
