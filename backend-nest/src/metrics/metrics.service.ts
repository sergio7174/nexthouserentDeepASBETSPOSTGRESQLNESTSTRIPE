// src/metrics/metrics.service.ts
import { Inject, Injectable } from "@nestjs/common";
import { count, desc, eq, inArray, or, sql } from "drizzle-orm";
import { AppDb, DRIZZLE_DB } from "../database/database.module";
import { bookingDetails, houses, users } from "../database/schema";
import {
  ListMetricsQueryDto,
  MaintenanceMetricsQueryDto,
  MaintenanceQueryStatus,
} from "./metrics.dto";

type TrackedMaintenanceStatus =
  | "Pending"
  | "In Progress"
  | "Completed"
  | "Rejected";

const TRACKED_MAINTENANCE_STATUSES: TrackedMaintenanceStatus[] = [
  "Pending",
  "In Progress",
  "Completed",
  "Rejected",
];

@Injectable()
export class MetricsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: AppDb) {}

  private withCompatId<T extends { id: number }>(row: T): T & { _id: number } {
    return {
      ...row,
      _id: row.id,
    };
  }

  private resolveMaintenanceStatuses(
    status?: MaintenanceQueryStatus
  ): TrackedMaintenanceStatus[] {
    if (status && status !== "All") {
      return [status];
    }
    return TRACKED_MAINTENANCE_STATUSES;
  }

  async getDashboardStats() {
    const userCounts = await this.db
      .select({
        role: users.role,
        total: count(),
      })
      .from(users)
      .groupBy(users.role);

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
      if (item.role === "Tenant") stats.tenants = roleCount;
      if (item.role === "Admin") stats.admins = roleCount;
      if (item.role === "Owner") stats.owners = roleCount;
    }

    const [activeUsersRow] = await this.db
      .select({ total: count() })
      .from(users)
      .where(inArray(users.role, ["Admin", "Owner", "Tenant"]));
    stats.activeUsersCount = Number(activeUsersRow?.total) || 0;

    const [activeContractsRow] = await this.db
      .select({ total: count() })
      .from(bookingDetails)
      .where(eq(bookingDetails.contract, true));
    stats.activeContracts = Number(activeContractsRow?.total) || 0;

    const [fundsRow] = await this.db
      .select({
        totalFunds: sql<number>`coalesce(sum(${bookingDetails.RentPrice}), 0)::int`,
      })
      .from(bookingDetails)
      .where(
        or(
          eq(bookingDetails.initialAmountToPayStatus, "Paid"),
          eq(bookingDetails.lastPaymentStatus, "Completed")
        )
      );
    stats.incomingFunds = Number(fundsRow?.totalFunds) || 0;

    const [maintRow] = await this.db
      .select({ total: count() })
      .from(bookingDetails)
      .where(
        inArray(bookingDetails.maintenaceRequestStatus, [
          "Pending",
          "In Progress",
        ])
      );
    stats.maintenanceRequests = Number(maintRow?.total) || 0;

    return {
      success: true,
      data: stats,
    };
  }

  async getLatestCreatedHouses(query: ListMetricsQueryDto) {
    const limit = query.limit ?? 12;

    const rows = await this.db
      .select()
      .from(houses)
      .orderBy(desc(houses.createdAt))
      .limit(limit);

    return {
      success: true,
      data: rows.map((row) => this.withCompatId(row)),
    };
  }

  async getLatestBookedHouses(query: ListMetricsQueryDto) {
    const limit = query.limit ?? 12;

    const rows = await this.db
      .select()
      .from(bookingDetails)
      .orderBy(desc(bookingDetails.bookedAt))
      .limit(limit);

    return {
      success: true,
      data: rows.map((row) => this.withCompatId(row)),
    };
  }

  async getLatestMaintenanceRequests(query: MaintenanceMetricsQueryDto) {
    const limit = query.limit ?? 12;
    const statuses = this.resolveMaintenanceStatuses(query.status);

    const rows = await this.db
      .select()
      .from(bookingDetails)
      .where(inArray(bookingDetails.maintenaceRequestStatus, statuses))
      .orderBy(desc(bookingDetails.updatedAt))
      .limit(limit);

    return {
      success: true,
      data: rows.map((row) => this.withCompatId(row)),
    };
  }

  async getAllMaintenanceRequests(query: MaintenanceMetricsQueryDto) {
    const statuses = this.resolveMaintenanceStatuses(query.status);

    const baseQuery = this.db
      .select()
      .from(bookingDetails)
      .where(inArray(bookingDetails.maintenaceRequestStatus, statuses))
      .orderBy(desc(bookingDetails.updatedAt));

    const rows =
      query.limit !== undefined
        ? await baseQuery.limit(query.limit)
        : await baseQuery;

    return {
      success: true,
      data: rows.map((row) => this.withCompatId(row)),
    };
  }
}