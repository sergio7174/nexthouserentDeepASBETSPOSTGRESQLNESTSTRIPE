// src/bookings/bookings.service.ts
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { desc, eq } from "drizzle-orm";
import { AppDb, DRIZZLE_DB } from "../database/database.module";
import { bookingDetails } from "../database/schema";
import {
  CreateBookingMaintReqDto,
  MaintenanceRequestStatus,
  UpdateBookingDto,
  UpdateBookingHouseCheckedDto,
  UpdateBookingMaintReqDto,
  CreateBookingDto
} from "./bookings.dto";

const ALLOWED_MAINTENANCE_STATUSES = new Set<MaintenanceRequestStatus>([
  "In Progress",
  "Completed",
  "Rejected",
  "Pending",
  "None",
]);

export interface UploadedBookingFile {
  filename: string;
  path?: string;
  originalname?: string;
  mimetype?: string;
  size?: number;
}

type BookingSelectRow = typeof bookingDetails.$inferSelect;
type BookingInsertRow = typeof bookingDetails.$inferInsert;

@Injectable()
export class BookingsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: AppDb) {}

  private parsePositiveInt(rawId: string, label = "ID"): number {
    const trimmed = String(rawId).trim();
    if (!/^\d+$/.test(trimmed)) {
      throw new BadRequestException(`Invalid positive integer ${label}.`);
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(`Invalid positive integer ${label}.`);
    }
    return parsed;
  }

  private serializeBooking(row: BookingSelectRow) {
    return {
      ...row,
      _id: row.id,
    };
  }

  async createBooking(dto: CreateBookingDto) {
    const now = new Date();

    const bookingValues: BookingInsertRow = {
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
      .insert(bookingDetails)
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
      .from(bookingDetails)
      .orderBy(desc(bookingDetails.createdAt))
      .limit(12);

    return {
      success: true,
      data: rows.map((row) => this.serializeBooking(row)),
    };
  }

  async deleteBooking(rawId: string) {
    const id = this.parsePositiveInt(rawId, "booking ID");

    const [deleted] = await this.db
      .delete(bookingDetails)
      .where(eq(bookingDetails.id, id))
      .returning();

    if (!deleted) {
      throw new NotFoundException("Booking not found");
    }

    return { message: "Booking Deleted Successfully" };
  }

  async updateBooking(
    rawId: string,
    dto: UpdateBookingDto,
    file?: UploadedBookingFile
  ) {
    const id = this.parsePositiveInt(rawId, "booking ID");

    const uploadedImage =
      file?.path || (file?.filename ? `/uploads/${file.filename}` : undefined);

    const patchData: Partial<BookingInsertRow> = {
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
      .update(bookingDetails)
      .set(patchData)
      .where(eq(bookingDetails.id, id))
      .returning();

    if (!updatedRow) {
      throw new NotFoundException("Booking not found");
    }

    return {
      message: "Booking updated successfully",
      updatedBooking: this.serializeBooking(updatedRow),
    };
  }

  async getSingleBooking(rawId: string) {
    const id = this.parsePositiveInt(rawId, "booking ID");

    const [row] = await this.db
      .select()
      .from(bookingDetails)
      .where(eq(bookingDetails.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException("Booking not found");
    }

    return {
      message: "Single Booking Fetched Successfully",
      Booking: this.serializeBooking(row),
    };
  }

  async listAllBookingsByTenantId(rawTenantId: string) {
    const tenantId = this.parsePositiveInt(rawTenantId, "tenantId");

    const rows = await this.db
      .select()
      .from(bookingDetails)
      .where(eq(bookingDetails.tenantId, tenantId))
      .orderBy(desc(bookingDetails.createdAt))
      .limit(12);

    const Bookings = rows.map((row) => this.serializeBooking(row));

    if (Bookings.length === 0) {
      throw new NotFoundException({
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

  async listAllBookingsByOwnerId(rawOwnerId: string) {
    const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");

    const rows = await this.db
      .select()
      .from(bookingDetails)
      .where(eq(bookingDetails.ownerId, ownerId))
      .orderBy(desc(bookingDetails.createdAt))
      .limit(12);

    const ownerbooking = rows.map((row) => this.serializeBooking(row));

    if (ownerbooking.length === 0) {
      throw new NotFoundException({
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

  async updateBookingHouseChecked(
    rawId: string,
    dto: UpdateBookingHouseCheckedDto
  ) {
    const id = this.parsePositiveInt(rawId, "booking ID");

    const today = new Date();
    const currentDay = today.getDate();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    const totalDaysInMonth = new Date(
      currentYear,
      currentMonth + 1,
      0
    ).getDate();
    const dailyRate = dto.RentPrice / totalDaysInMonth;
    const daysLeftInMonth = totalDaysInMonth - currentDay + 1;
    const initialAmountToPay = Math.round(dailyRate * daysLeftInMonth);

    const [updatedRow] = await this.db
      .update(bookingDetails)
      .set({
        ownerChecked: dto.ownerChecked,
        approvalStatus: dto.approvalStatus,
        leftdays: daysLeftInMonth,
        initialAmountToPay,
        initialAmountToPayStatus: "Not Paid",
        contract: true,
        updatedAt: new Date(),
      })
      .where(eq(bookingDetails.id, id))
      .returning();

    if (!updatedRow) {
      throw new NotFoundException("Booking not found");
    }

    return {
      message: "Booking updated successfully",
      updatedHousebookedownerChecked: this.serializeBooking(updatedRow),
    };
  }

  async createMaintenanceRequest(
    rawId: string,
    dto: CreateBookingMaintReqDto
  ) {
    const id = this.parsePositiveInt(rawId, "booking ID");

    const [updatedRow] = await this.db
      .update(bookingDetails)
      .set({
        maintenaceRequest: dto.maintenaceRequest.trim(),
        updatedAt: new Date(),
      })
      .where(eq(bookingDetails.id, id))
      .returning();

    if (!updatedRow) {
      throw new NotFoundException("Booking not found");
    }

    return {
      message: "Booking updated successfully",
      maintenaceRequestUpdated: this.serializeBooking(updatedRow),
    };
  }

  async updateMaintenanceRequest(rawId: string, dto: UpdateBookingMaintReqDto) {
  const id = this.parsePositiveInt(rawId, "booking ID");

  const [existing] = await this.db
    .select()
    .from(bookingDetails)
    .where(eq(bookingDetails.id, id))
    .limit(1);

  if (!existing) {
    throw new NotFoundException("Booking not found");
  }

  const allowedStatuses: MaintenanceRequestStatus[] = [
    "In Progress",
    "Completed",
    "Rejected",
    "Pending",
    "None",
  ];

  const nextRequest =
    typeof dto.maintenaceRequest === "string"
      ? dto.maintenaceRequest.trim()
      : (existing.maintenaceRequest ?? "");

  const trimmedStatus =
    typeof dto.maintenaceRequestStatus === "string"
      ? dto.maintenaceRequestStatus.trim()
      : "";

  const nextStatus: MaintenanceRequestStatus = allowedStatuses.includes(
    trimmedStatus as MaintenanceRequestStatus
  )
    ? (trimmedStatus as MaintenanceRequestStatus)
    : allowedStatuses.includes(
          existing.maintenaceRequestStatus as MaintenanceRequestStatus
        )
      ? (existing.maintenaceRequestStatus as MaintenanceRequestStatus)
      : "None";

  const [updatedRow] = await this.db
    .update(bookingDetails)
    .set({
      maintenaceRequest: nextRequest,
      maintenaceRequestStatus: nextStatus,
      updatedAt: new Date(),
    })
    .where(eq(bookingDetails.id, id))
    .returning();

  return {
    message: "Maintenance request updated successfully",
    updatedBooking: this.serializeBooking(updatedRow),
  };
}
}