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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
// src/payments/payments.service.ts
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const stripe_1 = __importDefault(require("stripe"));
const database_module_1 = require("../database/database.module");
const schema_1 = require("../database/schema");
let PaymentsService = class PaymentsService {
    configService;
    db;
    stripe;
    constructor(configService, db) {
        this.configService = configService;
        this.db = db;
        const secretKey = this.configService.get("STRIPE_SECRET_KEY") ||
            process.env.STRIPE_SECRET_KEY;
        if (!secretKey) {
            throw new Error("STRIPE_SECRET_KEY is required to initialize Stripe.");
        }
        this.stripe = new stripe_1.default(secretKey);
    }
    async createCheckoutSession(dto) {
        console.log("Iam at payments.service - line 39 - createCheckoutSession ");
        try {
            const bookingId = Number(dto.bookingId);
            console.log("Iam at payments.service - line 42 - createCheckoutSession - bookingId: " +
                bookingId);
            if (!/^[1-9]\d*$/.test(String(dto.bookingId).trim()) ||
                !Number.isSafeInteger(bookingId) ||
                bookingId <= 0) {
                throw new common_1.BadRequestException("bookingId must be a valid positive integer");
            }
            const bookings = await this.db
                .select()
                .from(schema_1.bookingDetails)
                .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, bookingId))
                .orderBy((0, drizzle_orm_1.desc)(schema_1.bookingDetails.bookedAt));
            console.log("Iam at payments.service - line 58 - createCheckoutSession - bookings.length: " +
                bookings.length);
            if (bookings.length === 0) {
                throw new common_1.NotFoundException("Booking not found");
            }
            const targetBooking = bookings[0];
            console.log("Iam at payments.service - line 59 - createCheckoutSession - targetBooking.tenantId: " +
                targetBooking.tenantId);
            let house = null;
            if (targetBooking.houseId !== null &&
                targetBooking.houseId !== undefined) {
                const [foundHouse] = await this.db
                    .select()
                    .from(schema_1.houses)
                    .where((0, drizzle_orm_1.eq)(schema_1.houses.id, targetBooking.houseId))
                    .limit(1);
                house = foundHouse ?? null;
            }
            const nightlyRate = Number(house?.RentPrice) ||
                Number(targetBooking.RentPrice) ||
                Number(targetBooking.initialAmountToPay) ||
                100;
            const unitAmountCents = Math.round(nightlyRate * 100);
            if (!Number.isSafeInteger(unitAmountCents) || unitAmountCents <= 0) {
                throw new common_1.BadRequestException("Booking has no valid amount due.");
            }
            const clientUrl = (this.configService.get("CLIENT_URL") ||
                this.configService.get("FRONTEND_URL") ||
                process.env.CLIENT_URL ||
                process.env.FRONTEND_URL ||
                "http://localhost:3000").replace(/\/+$/, "");
            const houseLabel = house?.houseCode ||
                targetBooking.houseCode ||
                targetBooking.houseId ||
                targetBooking.id;
            "Iam at payments.service - line 116 - createCheckoutSession - houseLabel: " +
                houseLabel;
            const session = await this.stripe.checkout.sessions.create({
                mode: "payment",
                line_items: [
                    {
                        price_data: {
                            currency: "usd",
                            product_data: {
                                name: dto.productName?.trim() || `House Booking (${houseLabel})`,
                            },
                            unit_amount: unitAmountCents,
                        },
                        quantity: 1,
                    },
                ],
                metadata: {
                    bookingId: String(targetBooking.id),
                },
                success_url: dto.successUrl?.trim() ||
                    `${clientUrl}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: dto.cancelUrl?.trim() ||
                    `${clientUrl}/booking/cancel?booking_id=${targetBooking.id}`,
            });
            console.log("Iam at payments.service - line 143 - createCheckoutSession - pass session: ");
            const paidAt = new Date();
            await this.db
                .update(schema_1.bookingDetails)
                .set({
                stripeSessionId: session.id,
                paymentStatus: "paid",
                lastPaymentStatus: "Completed",
                lastPaymentDate: paidAt,
                paidAt,
                updatedAt: paidAt,
            })
                .where((0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, targetBooking.id));
            console.log("Iam at payments.service - line 156 - createCheckoutSession - booking.details Updated ");
            return {
                id: session.id,
                url: session.url,
                sessionId: session.id,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const message = err instanceof Error ? err.message : "Failed to create checkout session";
            throw new common_1.InternalServerErrorException(message);
        }
    }
    async confirmCheckoutSession(sessionId) {
        try {
            const trimmedSessionId = sessionId?.trim();
            if (!trimmedSessionId) {
                throw new common_1.BadRequestException("sessionId is required");
            }
            const session = await this.stripe.checkout.sessions.retrieve(trimmedSessionId);
            if (session.payment_status !== "paid") {
                return {
                    paid: false,
                    paymentStatus: session.payment_status,
                    sessionId: session.id,
                };
            }
            const bookingIdFromMetadata = session.metadata?.bookingId
                ? Number(session.metadata.bookingId)
                : NaN;
            const whereClause = Number.isSafeInteger(bookingIdFromMetadata) && bookingIdFromMetadata > 0
                ? (0, drizzle_orm_1.eq)(schema_1.bookingDetails.id, bookingIdFromMetadata)
                : (0, drizzle_orm_1.eq)(schema_1.bookingDetails.stripeSessionId, session.id);
            console.log("Iam at payments.service - line 193 -session.id: " + session.id);
            const [updatedBooking] = await this.db
                .update(schema_1.bookingDetails)
                .set({
                stripeSessionId: session.id,
                updatedAt: new Date()
            })
                .where(whereClause)
                .returning();
            if (!updatedBooking) {
                throw new common_1.NotFoundException("Matching booking not found to update payment status");
            }
            console.log("Iam at payments.service - line 213 - updatedBooking.id: " + updatedBooking.id);
            return {
                paid: true,
                paymentStatus: "paid",
                sessionId: session.id,
                bookingId: updatedBooking.id,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            const message = err instanceof Error
                ? err.message
                : "Failed to confirm checkout session";
            throw new common_1.InternalServerErrorException(message);
        }
    }
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(config_1.ConfigService)),
    __param(1, (0, common_1.Inject)(database_module_1.DRIZZLE_DB)),
    __metadata("design:paramtypes", [config_1.ConfigService, node_postgres_1.NodePgDatabase])
], PaymentsService);
