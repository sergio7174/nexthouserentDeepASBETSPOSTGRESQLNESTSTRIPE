"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingsService = void 0;
// src/bookings/bookings.service.ts
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const database_module_1 = require("../database/database.module");
const schema_1 = require("../database/schema");
const ALLOWED_MAINTENANCE_STATUSES = new Set([
    "In Progress",
    "Completed",
    "Rejected",
    "Pending",
    "None",
]);
let BookingsService = class BookingsService {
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
    serializeBooking(row) {
        return {
            ...row,
            _id: row.id,
        };
    }
    async createBooking(dto) {
        const now = new Date();
        const bookingValues = {
            ownerId: dto.ownerId,
            ownerfullname: dto.ownerfullname.trim(),
            owneremail: dto.owneremail.trim().toLowerCase(),
            tenantId: dto.tenantId,
            tenantfullname: dto.tenantfullname.trim(),
            tenantemail: dto.tenantemail.trim().toLowerCase(),
            houseId: dto.houseId,
            houseCode: dto.houseCode.trim(),
            state: dto.state.trim(),
            city: dto.city.trim(),
            street: dto.street.trim(),
            image: dto.image ?? null,
            bookedAt: now,
            ownerChecked: false,
            approvalStatus: "notApplied",
            leftdays: 0,
            ContractInitDay: now,
            notification: "",
            RentPrice: dto.RentPrice,
            contract: false,
            maintenaceRequest: "",
            maintenaceRequestStatus: "None",
            lastPaymentDate: now,
            createdAt: now,
            updatedAt: now,
        };
        const [created] = await this.db
            .insert(schema_1.bookingDetails)
            .values(bookingValues)
            .returning();
        return {
            newBooking: this.serializeBooking(created),
            message: "Booking Created Successfully ..",
        };
    }
    async listAllBookings() {
        const rows = await this.db
            .select()
            .from(schema_1.bookingDetails)
            .orderBy((0, drizzle_orm_1.desc)(schema_1.bookingDetails.createdAt))
            .limit(12);
        return {
            success: true,
            data: rows.map((row) => this.serializeBooking(row)),
        };
    }
    async deleteBooking(rawId) {
        const id = this.parsePositiveInt(rawId, "booking ID");
        const [deleted] = await this.db
            .delete(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, id))
            .returning();
        if (!deleted) {
            throw new common_1.NotFoundException("Booking not found");
        }
        return { message: "Booking Deleted Successfully" };
    }
    async updateBooking(rawId, dto, file) {
        const id = this.parsePositiveInt(rawId, "booking ID");
        const uploadedImage = file?.path || (file?.filename ? `/uploads/${file.filename}` : undefined);
        const patchData = {
            ...dto,
            ...(dto.ownerfullname !== undefined
                ? { ownerfullname: dto.ownerfullname.trim() }
                : {}),
            ...(dto.owneremail !== undefined
                ? { owneremail: dto.owneremail.trim().toLowerCase() }
                : {}),
            ...(dto.tenantfullname !== undefined
                ? { tenantfullname: dto.tenantfullname.trim() }
                : {}),
            ...(dto.tenantemail !== undefined
                ? { tenantemail: dto.tenantemail.trim().toLowerCase() }
                : {}),
            ...(dto.houseCode !== undefined ? { houseCode: dto.houseCode.trim() } : {}),
            ...(dto.state !== undefined ? { state: dto.state.trim() } : {}),
            ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
            ...(dto.street !== undefined ? { street: dto.street.trim() } : {}),
            ...(dto.notification !== undefined
                ? { notification: dto.notification.trim() }
                : {}),
            ...(uploadedImage ? { image: uploadedImage } : {}),
            updatedAt: new Date(),
        };
        const [updatedRow] = await this.db
            .update(schema_1.bookingDetails)
            .set(patchData)
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, id))
            .returning();
        if (!updatedRow) {
            throw new common_1.NotFoundException("Booking not found");
        }
        return {
            message: "Booking updated successfully",
            updatedBooking: this.serializeBooking(updatedRow),
        };
    }
    async getSingleBooking(rawId) {
        const id = this.parsePositiveInt(rawId, "booking ID");
        const [row] = await this.db
            .select()
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, id))
            .limit(1);
        if (!row) {
            throw new common_1.NotFoundException("Booking not found");
        }
        return {
            message: "Single Booking Fetched Successfully",
            Booking: this.serializeBooking(row),
        };
    }
    async listAllBookingsByTenantId(rawTenantId) {
        const tenantId = this.parsePositiveInt(rawTenantId, "tenantId");
        const rows = await this.db
            .select()
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.tenantId, tenantId))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.bookingDetails.createdAt))
            .limit(12);
        const Bookings = rows.map((row) => this.serializeBooking(row));
        if (Bookings.length === 0) {
            throw new common_1.NotFoundException({
                message: "No bookings found for this tenant",
                total: 0,
                Bookings: [],
            });
        }
        return {
            message: "All Bookings fetched successfully",
            total: Bookings.length,
            Bookings,
        };
    }
    async listAllBookingsByOwnerId(rawOwnerId) {
        const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");
        const rows = await this.db
            .select()
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.ownerId, ownerId))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.bookingDetails.createdAt))
            .limit(12);
        const ownerbooking = rows.map((row) => this.serializeBooking(row));
        if (ownerbooking.length === 0) {
            throw new common_1.NotFoundException({
                message: "No bookings found for this ownerId",
                total: 0,
                ownerbooking: [],
            });
        }
        return {
            message: "Houses fetched successfully for owner and booked: true",
            total: ownerbooking.length,
            ownerbooking,
        };
    }
    async updateBookingHouseChecked(rawId, dto) {
        const id = this.parsePositiveInt(rawId, "booking ID");
        const today = new Date();
        const currentDay = today.getDate();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth();
        const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const dailyRate = dto.RentPrice / totalDaysInMonth;
        const daysLeftInMonth = totalDaysInMonth - currentDay + 1;
        const initialAmountToPay = Math.round(dailyRate * daysLeftInMonth);
        const [updatedRow] = await this.db
            .update(schema_1.bookingDetails)
            .set({
            ownerChecked: dto.ownerChecked,
            approvalStatus: dto.approvalStatus,
            leftdays: daysLeftInMonth,
            initialAmountToPay,
            initialAmountToPayStatus: "Not Paid",
            contract: true,
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, id))
            .returning();
        if (!updatedRow) {
            throw new common_1.NotFoundException("Booking not found");
        }
        return {
            message: "Booking updated successfully",
            updatedHousebookedownerChecked: this.serializeBooking(updatedRow),
        };
    }
    async createMaintenanceRequest(rawId, dto) {
        const id = this.parsePositiveInt(rawId, "booking ID");
        const [updatedRow] = await this.db
            .update(schema_1.bookingDetails)
            .set({
            maintenaceRequest: dto.maintenaceRequest.trim(),
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, id))
            .returning();
        if (!updatedRow) {
            throw new common_1.NotFoundException("Booking not found");
        }
        return {
            message: "Booking updated successfully",
            maintenaceRequestUpdated: this.serializeBooking(updatedRow),
        };
    }
    async updateMaintenanceRequest(rawId, dto) {
        const id = this.parsePositiveInt(rawId, "booking ID");
        const [existing] = await this.db
            .select()
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, id))
            .limit(1);
        if (!existing) {
            throw new common_1.NotFoundException("Booking not found");
        }
        const allowedStatuses = [
            "In Progress",
            "Completed",
            "Rejected",
            "Pending",
            "None",
        ];
        const nextRequest = typeof dto.maintenaceRequest === "string"
            ? dto.maintenaceRequest.trim()
            : (existing.maintenaceRequest ?? "");
        const trimmedStatus = typeof dto.maintenaceRequestStatus === "string"
            ? dto.maintenaceRequestStatus.trim()
            : "";
        const nextStatus = allowedStatuses.includes(trimmedStatus)
            ? trimmedStatus
            : allowedStatuses.includes(existing.maintenaceRequestStatus)
                ? existing.maintenaceRequestStatus
                : "None";
        const [updatedRow] = await this.db
            .update(schema_1.bookingDetails)
            .set({
            maintenaceRequest: nextRequest,
            maintenaceRequestStatus: nextStatus,
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, id))
            .returning();
        return {
            message: "Maintenance request updated successfully",
            updatedBooking: this.serializeBooking(updatedRow),
        };
    }
};
exports.BookingsService = BookingsService;
exports.BookingsService = BookingsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_DB)),
    __metadata("design:paramtypes", [Object])
], BookingsService);
