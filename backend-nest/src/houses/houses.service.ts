// src/houses/houses.service.ts
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import * as fs from "fs";
import * as path from "path";
import { AppDb, DRIZZLE_DB } from "../database/database.module";
import { houses } from "../database/schema";
import {
  CreateHouseDto,
  DeleteHouseImageDto,
  UpdateHouseBookedDto,
  UpdateHouseDto,
} from "./houses.dto";

export interface UploadedHouseFile {
  filename: string;
  path?: string;
  originalname?: string;
  mimetype?: string;
  size?: number;
}

function normalizeStringArray(
  value: unknown,
  fallback: string[] = []
): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return fallback;

    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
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

type HouseSelectRow = typeof houses.$inferSelect;
type HouseInsertRow = typeof houses.$inferInsert;

@Injectable()
export class HousesService {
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

  private serializeHouse(row: HouseSelectRow) {
    return {
      ...row,
      _id: row.id,
    };
  }

  async createHouse(dto: CreateHouseDto, file?: UploadedHouseFile) {
    const [existing] = await this.db
      .select({ id: houses.id })
      .from(houses)
      .where(eq(houses.houseCode, dto.houseCode.trim()))
      .limit(1);

    if (existing) {
      throw new ConflictException("houseCode already exists");
    }

    const now = new Date();
    const imagePath =
      file?.path ||
      (file?.filename ? `/uploads/${file.filename}` : null) ||
      dto.image?.trim() ||
      "/uploads/default-house.jpg";

    const values: HouseInsertRow = {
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

    const [created] = await this.db.insert(houses).values(values).returning();

    return {
      NewHouse: this.serializeHouse(created),
      message: "House Created Successfully ..",
    };
  }

  async deleteImage(dto: DeleteHouseImageDto) {
    const uploadsRoot = path.resolve(process.cwd(), "uploads");
    const relativeTarget = dto.image.replace(/^\/+/, "");
    const resolvedTarget = path.resolve(process.cwd(), relativeTarget);

    if (
      !resolvedTarget.startsWith(uploadsRoot + path.sep) &&
      resolvedTarget !== uploadsRoot
    ) {
      throw new BadRequestException("Invalid image path");
    }

    try {
      await fs.promises.unlink(resolvedTarget);
      return { message: "File deleted successfully" };
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "ENOENT") {
        throw new NotFoundException("File not found");
      }
      throw err;
    }
  }

  async listAllHouses() {
    const rows = await this.db
      .select()
      .from(houses)
      .orderBy(desc(houses.createdAt))
      .limit(12);

    return {
      success: true,
      data: rows.map((row) => this.serializeHouse(row)),
    };
  }

  async listAllHousesByOwnerId(rawOwnerId: string) {
    const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");

    const rows = await this.db
      .select()
      .from(houses)
      .where(eq(houses.ownerId, ownerId))
      .orderBy(desc(houses.createdAt))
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
      .from(houses)
      .where(eq(houses.booked, false))
      .orderBy(desc(houses.createdAt))
      .limit(12);

    const resultHouses = rows.map((row) => this.serializeHouse(row));

    return {
      message: "All Houses fetched successfully",
      total: resultHouses.length,
      houses: resultHouses,
    };
  }

  async listAllHousesByOwnerBookedFalse(rawOwnerId: string) {
    const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");

    const rows = await this.db
      .select()
      .from(houses)
      .where(and(eq(houses.ownerId, ownerId), eq(houses.booked, false)))
      .orderBy(desc(houses.createdAt))
      .limit(12);

    const availableHousesRaw = rows.map((row) => this.serializeHouse(row));

    return {
      message: "All Houses fetched successfully for owner and booked: false",
      total: availableHousesRaw.length,
      availableHousesRaw,
    };
  }

  async listAllHousesByOwnerBookedTrue(rawOwnerId: string) {
    const ownerId = this.parsePositiveInt(rawOwnerId, "ownerId");

    const rows = await this.db
      .select()
      .from(houses)
      .where(and(eq(houses.ownerId, ownerId), eq(houses.booked, true)))
      .orderBy(desc(houses.createdAt))
      .limit(12);

    const resultHouses = rows.map((row) => this.serializeHouse(row));

    return {
      message: "Houses fetched successfully for owner and booked: true",
      total: resultHouses.length,
      houses: resultHouses,
    };
  }

  async getSingleHouse(rawId: string) {
    const id = this.parsePositiveInt(rawId, "house ID");

    const [row] = await this.db
      .select()
      .from(houses)
      .where(eq(houses.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException("House not found");
    }

    return {
      message: "Single House Fetched Successfully",
      house: this.serializeHouse(row),
    };
  }

  async deleteHouse(rawId: string) {
    const id = this.parsePositiveInt(rawId, "house ID");

    const [housedeleted] = await this.db
      .delete(houses)
      .where(eq(houses.id, id))
      .returning();

    if (!housedeleted) {
      throw new NotFoundException("House not found");
    }

    return { message: "House Deleted Successfully" };
  }

  async updateHouse(
    rawId: string,
    dto: UpdateHouseDto,
    file?: UploadedHouseFile
  ) {
    const id = this.parsePositiveInt(rawId, "house ID");

    const uploadedImage =
      file?.path || (file?.filename ? `/uploads/${file.filename}` : undefined);

    const patchData: Partial<HouseInsertRow> = {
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
      .update(houses)
      .set(patchData)
      .where(eq(houses.id, id))
      .returning();

    if (!updatedRow) {
      throw new NotFoundException("House not found");
    }

    return {
      message: "House updated successfully",
      updatedHouse: this.serializeHouse(updatedRow),
    };
  }

  async updateHouseBooked(rawId: string, dto: UpdateHouseBookedDto) {
    const id = this.parsePositiveInt(rawId, "house ID");

    const [updatedRow] = await this.db
      .update(houses)
      .set({
        booked: dto.booked,
        updatedAt: new Date(),
      })
      .where(eq(houses.id, id))
      .returning();

    if (!updatedRow) {
      throw new NotFoundException("House not found");
    }

    return {
      message: "House updated successfully",
      updatedHousebooked: this.serializeHouse(updatedRow),
    };
  }

  async updateHouseOldImage(rawId: string, dto: UpdateHouseDto) {
    const id = this.parsePositiveInt(rawId, "house ID");

    const patchData: Partial<HouseInsertRow> = {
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
      .update(houses)
      .set(patchData)
      .where(eq(houses.id, id))
      .returning();

    if (!updatedRow) {
      throw new NotFoundException("House not found");
    }

    return {
      message: "House updated successfully",
      updatedHouse: this.serializeHouse(updatedRow),
    };
  }
}