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
exports.MetricsService = void 0;
// src/metrics/metrics.service.ts
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const database_module_1 = require("../database/database.module");
const schema_1 = require("../database/schema");
const TRACKED_MAINTENANCE_STATUSES = [
    "Pending",
    "In Progress",
    "Completed",
    "Rejected",
];
let MetricsService = class MetricsService {
    db;
    constructor(db) {
        this.db = db;
    }
    withCompatId(row) {
        return {
            ...row,
            _id: row.id,
        };
    }
    resolveMaintenanceStatuses(status) {
        if (status && status !== "All") {
            return [status];
        }
        return TRACKED_MAINTENANCE_STATUSES;
    }
    async getDashboardStats() {
        const userCounts = await this.db
            .select({
            role: schema_1.users.role,
            total: (0, drizzle_orm_1.count)(),
        })
            .from(schema_1.users)
            .groupBy(schema_1.users.role);
        const stats = {
            tenants: 0,
            admins: 0,
            owners: 0,
            activeContracts: 0,
            incomingFunds: 0,
            maintenanceRequests: 0,
            activeUsersCount: 0,
        };
        for (const item of userCounts) {
            const roleCount = Number(item.total) || 0;
            if (item.role === "Tenant")
                stats.tenants = roleCount;
            if (item.role === "Admin")
                stats.admins = roleCount;
            if (item.role === "Owner")
                stats.owners = roleCount;
        }
        const [activeUsersRow] = await this.db
            .select({ total: (0, drizzle_orm_1.count)() })
            .from(schema_1.users)
            .where((0, drizzle_orm_1.inArray)(schema_1.users.role, ["Admin", "Owner", "Tenant"]));
        stats.activeUsersCount = Number(activeUsersRow?.total) || 0;
        const [activeContractsRow] = await this.db
            .select({ total: (0, drizzle_orm_1.count)() })
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.contract, true));
        stats.activeContracts = Number(activeContractsRow?.total) || 0;
        const [fundsRow] = await this.db
            .select({
            totalFunds: (0, drizzle_orm_1.sql) `coalesce(sum(${schema_1.bookingDetails.RentPrice}), 0)::int`,
        })
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.or)((0, drizzle_orm_1.eq)(schema_1.bookingDetails.initialAmountToPayStatus, "Paid"), (0, drizzle_orm_1.eq)(schema_1.bookingDetails.lastPaymentStatus, "Completed")));
        stats.incomingFunds = Number(fundsRow?.totalFunds) || 0;
        const [maintRow] = await this.db
            .select({ total: (0, drizzle_orm_1.count)() })
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.inArray)(schema_1.bookingDetails.maintenaceRequestStatus, [
            "Pending",
            "In Progress",
        ]));
        stats.maintenanceRequests = Number(maintRow?.total) || 0;
        return {
            success: true,
            data: stats,
        };
    }
    async getLatestCreatedHouses(query) {
        const limit = query.limit ?? 12;
        const rows = await this.db
            .select()
            .from(schema_1.houses)
            .orderBy((0, drizzle_orm_1.desc)(schema_1.houses.createdAt))
            .limit(limit);
        return {
            success: true,
            data: rows.map((row) => this.withCompatId(row)),
        };
    }
    async getLatestBookedHouses(query) {
        const limit = query.limit ?? 12;
        const rows = await this.db
            .select()
            .from(schema_1.bookingDetails)
            .orderBy((0, drizzle_orm_1.desc)(schema_1.bookingDetails.bookedAt))
            .limit(limit);
        return {
            success: true,
            data: rows.map((row) => this.withCompatId(row)),
        };
    }
    async getLatestMaintenanceRequests(query) {
        const limit = query.limit ?? 12;
        const statuses = this.resolveMaintenanceStatuses(query.status);
        const rows = await this.db
            .select()
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.inArray)(schema_1.bookingDetails.maintenaceRequestStatus, statuses))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.bookingDetails.updatedAt))
            .limit(limit);
        return {
            success: true,
            data: rows.map((row) => this.withCompatId(row)),
        };
    }
    async getAllMaintenanceRequests(query) {
        const statuses = this.resolveMaintenanceStatuses(query.status);
        const baseQuery = this.db
            .select()
            .from(schema_1.bookingDetails)
            .where((0, drizzle_orm_1.inArray)(schema_1.bookingDetails.maintenaceRequestStatus, statuses))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.bookingDetails.updatedAt));
        const rows = query.limit !== undefined
            ? await baseQuery.limit(query.limit)
            : await baseQuery;
        return {
            success: true,
            data: rows.map((row) => this.withCompatId(row)),
        };
    }
};
exports.MetricsService = MetricsService;
exports.MetricsService = MetricsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_DB)),
    __metadata("design:paramtypes", [Object])
], MetricsService);
