// nexthouserentDeepASBETSPOSTGRESQLNEST/backend-nest/src/database/schema.ts
import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  varchar,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "Admin",
  "Owner",
  "Tenant",
  "None",
]);

export const approvalStatusEnum = pgEnum("approval_status", [
  "notApplied",
  "approved",
  "rejected",
]);

export const initialPaymentStatusEnum = pgEnum("initial_amount_to_pay_status", [
  "Paid",
  "Not Paid",
]);

export const maintenanceRequestStatusEnum = pgEnum(
  "maintenace_request_status",
  ["In Progress", "Completed", "Rejected", "Pending", "None"]
);

export const lastPaymentStatusEnum = pgEnum("last_payment_status", [
  "Completed",
  "Pending",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid",
  "paid",
  "failed",
]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  fullName: text("full_name"),
  email: text("email").unique(),
  ide: text("ide").unique(),
  password: text("password"),
  role: userRoleEnum("role").default("None").notNull(),
  image: text("image").notNull(),
  phoneNumber: text("phone_number"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const houses = pgTable("houses", {
  id: serial("id").primaryKey(),

  houseCode: text("house_code"),
  ownerId: integer("owner_id").references(() => users.id, {
    onDelete: "set null",
  }),
  ownerfullname: text("ownerfullname"),
  owneremail: text("owneremail").notNull(),

  description: text("description"),
  booked: boolean("booked").default(false).notNull(),

  pincode: text("pincode"),
  state: text("state"),
  city: text("city"),
  street: text("street"),
  landmark: text("landmark"),

  totalRooms: integer("total_rooms").default(0).notNull(),
  legalDocuments: text("legal_documents").array().default([]).notNull(),
  image: text("image"),
  RentPrice: integer("rent_price").default(0).notNull(),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const bookingDetails = pgTable("booking_details", {
  id: serial("id").primaryKey(),

  ownerId: integer("owner_id").references(() => users.id, {
    onDelete: "set null",
  }),
  ownerfullname: text("ownerfullname"),
  owneremail: text("owneremail"),

  tenantId: integer("tenant_id").references(() => users.id, {
    onDelete: "set null",
  }),
  tenantfullname: text("tenantfullname"),
  tenantemail: text("tenantemail"),

  houseId: integer("house_id").references(() => houses.id, {
    onDelete: "set null",
  }),
  houseCode: text("house_code"),
  state: text("state"),
  city: text("city"),
  street: text("street"),
  image: text("image"),

  bookedAt: timestamp("booked_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  ownerChecked: boolean("owner_checked").default(false).notNull(),
  approvalStatus: approvalStatusEnum("approval_status")
    .default("notApplied")
    .notNull(),
  leftdays: integer("leftdays").default(0).notNull(),
  ContractInitDay: timestamp("contract_init_day", { withTimezone: true })
    .defaultNow()
    .notNull(),

  notification: varchar("notification", { length: 100 }),
  RentPrice: integer("rent_price").default(0).notNull(),
  initialAmountToPay: integer("initial_amount_to_pay").default(0).notNull(),
  initialAmountToPayStatus: initialPaymentStatusEnum(
    "initial_amount_to_pay_status"
  )
    .default("Not Paid")
    .notNull(),

  contract: boolean("contract").default(false).notNull(),
  maintenaceRequest: varchar("maintenace_request", { length: 100 }),
  maintenaceRequestStatus: maintenanceRequestStatusEnum(
    "maintenace_request_status"
  )
    .default("None")
    .notNull(),

  lastPaymentDate: timestamp("last_payment_date", { withTimezone: true })
    .defaultNow()
    .notNull(),
  lastPaymentStatus: lastPaymentStatusEnum("last_payment_status")
    .default("Pending")
    .notNull(),
  paymentStatus: paymentStatusEnum("payment_status")
    .default("unpaid")
    .notNull(),
  stripeSessionId: text("stripe_session_id"),
  paidAt: timestamp("paid_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type House = typeof houses.$inferSelect;
export type NewHouse = typeof houses.$inferInsert;
export type BookingDetail = typeof bookingDetails.$inferSelect;
export type NewBookingDetail = typeof bookingDetails.$inferInsert;