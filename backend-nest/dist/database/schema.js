"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingDetails = exports.houses = exports.users = exports.paymentStatusEnum = exports.lastPaymentStatusEnum = exports.maintenanceRequestStatusEnum = exports.initialPaymentStatusEnum = exports.approvalStatusEnum = exports.userRoleEnum = void 0;
// nexthouserentDeepASBETSPOSTGRESQLNEST/backend-nest/src/database/schema.ts
const pg_core_1 = require("drizzle-orm/pg-core");
exports.userRoleEnum = (0, pg_core_1.pgEnum)("user_role", [
    "Admin",
    "Owner",
    "Tenant",
    "None",
]);
exports.approvalStatusEnum = (0, pg_core_1.pgEnum)("approval_status", [
    "notApplied",
    "approved",
    "rejected",
]);
exports.initialPaymentStatusEnum = (0, pg_core_1.pgEnum)("initial_amount_to_pay_status", [
    "Paid",
    "Not Paid",
]);
exports.maintenanceRequestStatusEnum = (0, pg_core_1.pgEnum)("maintenace_request_status", ["In Progress", "Completed", "Rejected", "Pending", "None"]);
exports.lastPaymentStatusEnum = (0, pg_core_1.pgEnum)("last_payment_status", [
    "Completed",
    "Pending",
]);
exports.paymentStatusEnum = (0, pg_core_1.pgEnum)("payment_status", [
    "unpaid",
    "paid",
    "failed",
]);
exports.users = (0, pg_core_1.pgTable)("users", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    fullName: (0, pg_core_1.text)("full_name"),
    email: (0, pg_core_1.text)("email").unique(),
    ide: (0, pg_core_1.text)("ide").unique(),
    password: (0, pg_core_1.text)("password"),
    role: (0, exports.userRoleEnum)("role").default("None").notNull(),
    image: (0, pg_core_1.text)("image").notNull(),
    phoneNumber: (0, pg_core_1.text)("phone_number"),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
});
exports.houses = (0, pg_core_1.pgTable)("houses", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    houseCode: (0, pg_core_1.text)("house_code"),
    ownerId: (0, pg_core_1.integer)("owner_id").references(() => exports.users.id, {
        onDelete: "set null",
    }),
    ownerfullname: (0, pg_core_1.text)("ownerfullname"),
    owneremail: (0, pg_core_1.text)("owneremail").notNull(),
    description: (0, pg_core_1.text)("description"),
    booked: (0, pg_core_1.boolean)("booked").default(false).notNull(),
    pincode: (0, pg_core_1.text)("pincode"),
    state: (0, pg_core_1.text)("state"),
    city: (0, pg_core_1.text)("city"),
    street: (0, pg_core_1.text)("street"),
    landmark: (0, pg_core_1.text)("landmark"),
    totalRooms: (0, pg_core_1.integer)("total_rooms").default(0).notNull(),
    legalDocuments: (0, pg_core_1.text)("legal_documents").array().default([]).notNull(),
    image: (0, pg_core_1.text)("image"),
    RentPrice: (0, pg_core_1.integer)("rent_price").default(0).notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
});
exports.bookingDetails = (0, pg_core_1.pgTable)("booking_details", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    ownerId: (0, pg_core_1.integer)("owner_id").references(() => exports.users.id, {
        onDelete: "set null",
    }),
    ownerfullname: (0, pg_core_1.text)("ownerfullname"),
    owneremail: (0, pg_core_1.text)("owneremail"),
    tenantId: (0, pg_core_1.integer)("tenant_id").references(() => exports.users.id, {
        onDelete: "set null",
    }),
    tenantfullname: (0, pg_core_1.text)("tenantfullname"),
    tenantemail: (0, pg_core_1.text)("tenantemail"),
    houseId: (0, pg_core_1.integer)("house_id").references(() => exports.houses.id, {
        onDelete: "set null",
    }),
    houseCode: (0, pg_core_1.text)("house_code"),
    state: (0, pg_core_1.text)("state"),
    city: (0, pg_core_1.text)("city"),
    street: (0, pg_core_1.text)("street"),
    image: (0, pg_core_1.text)("image"),
    bookedAt: (0, pg_core_1.timestamp)("booked_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    ownerChecked: (0, pg_core_1.boolean)("owner_checked").default(false).notNull(),
    approvalStatus: (0, exports.approvalStatusEnum)("approval_status")
        .default("notApplied")
        .notNull(),
    leftdays: (0, pg_core_1.integer)("leftdays").default(0).notNull(),
    ContractInitDay: (0, pg_core_1.timestamp)("contract_init_day", { withTimezone: true })
        .defaultNow()
        .notNull(),
    notification: (0, pg_core_1.varchar)("notification", { length: 100 }),
    RentPrice: (0, pg_core_1.integer)("rent_price").default(0).notNull(),
    initialAmountToPay: (0, pg_core_1.integer)("initial_amount_to_pay").default(0).notNull(),
    initialAmountToPayStatus: (0, exports.initialPaymentStatusEnum)("initial_amount_to_pay_status")
        .default("Not Paid")
        .notNull(),
    contract: (0, pg_core_1.boolean)("contract").default(false).notNull(),
    maintenaceRequest: (0, pg_core_1.varchar)("maintenace_request", { length: 100 }),
    maintenaceRequestStatus: (0, exports.maintenanceRequestStatusEnum)("maintenace_request_status")
        .default("None")
        .notNull(),
    lastPaymentDate: (0, pg_core_1.timestamp)("last_payment_date", { withTimezone: true })
        .defaultNow()
        .notNull(),
    lastPaymentStatus: (0, exports.lastPaymentStatusEnum)("last_payment_status")
        .default("Pending")
        .notNull(),
    paymentStatus: (0, exports.paymentStatusEnum)("payment_status")
        .default("unpaid")
        .notNull(),
    stripeSessionId: (0, pg_core_1.text)("stripe_session_id"),
    paidAt: (0, pg_core_1.timestamp)("paid_at", { withTimezone: true }),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
});
