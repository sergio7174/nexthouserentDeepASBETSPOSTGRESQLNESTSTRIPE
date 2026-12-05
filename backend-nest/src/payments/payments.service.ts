// src/payments/payments.service.ts
import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { desc, eq } from "drizzle-orm";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import Stripe from "stripe";
import { DRIZZLE_DB } from "../database/database.module";
import * as schema from "../database/schema";
import { bookingDetails, houses } from "../database/schema";
import { CreateCheckoutSessionDto } from "./payments.dto";

@Injectable()
export class PaymentsService {
  private readonly stripe: Stripe;

  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
    @Inject(DRIZZLE_DB) private readonly db: NodePgDatabase<typeof schema>
  ) {
    const secretKey =
      this.configService.get<string>("STRIPE_SECRET_KEY") ||
      process.env.STRIPE_SECRET_KEY;

    if (!secretKey) {
      throw new Error("STRIPE_SECRET_KEY is required to initialize Stripe.");
    }

    this.stripe = new Stripe(secretKey);
  }

  async createCheckoutSession(dto: CreateCheckoutSessionDto) {
    console.log("Iam at payments.service - line 39 - createCheckoutSession ");
    try {
      const bookingId = Number(dto.bookingId);
      console.log(
        "Iam at payments.service - line 42 - createCheckoutSession - bookingId: " +
          bookingId
      );

      if (
        !/^[1-9]\d*$/.test(String(dto.bookingId).trim()) ||
        !Number.isSafeInteger(bookingId) ||
        bookingId <= 0
      ) {
        throw new BadRequestException(
          "bookingId must be a valid positive integer"
        );
      }

      const bookings = await this.db
        .select()
        .from(bookingDetails)
        .where(eq(bookingDetails.id, bookingId))
        .orderBy(desc(bookingDetails.bookedAt));

      console.log(
        "Iam at payments.service - line 58 - createCheckoutSession - bookings.length: " +
          bookings.length
      );
      if (bookings.length === 0) {
        throw new NotFoundException("Booking not found");
      }

      const targetBooking = bookings[0];
      console.log(
        "Iam at payments.service - line 59 - createCheckoutSession - targetBooking.tenantId: " +
          targetBooking.tenantId
      );

      let house: typeof houses.$inferSelect | null = null;
      if (
        targetBooking.houseId !== null &&
        targetBooking.houseId !== undefined
      ) {
        const [foundHouse] = await this.db
          .select()
          .from(houses)
          .where(eq(houses.id, targetBooking.houseId))
          .limit(1);
        house = foundHouse ?? null;
      }

      const nightlyRate =
        Number(house?.RentPrice) ||
        Number(targetBooking.RentPrice) ||
        Number(targetBooking.initialAmountToPay) ||
        100;

      const unitAmountCents = Math.round(nightlyRate * 100);

      if (!Number.isSafeInteger(unitAmountCents) || unitAmountCents <= 0) {
        throw new BadRequestException("Booking has no valid amount due.");
      }

      const clientUrl = (
        this.configService.get<string>("CLIENT_URL") ||
        this.configService.get<string>("FRONTEND_URL") ||
        process.env.CLIENT_URL ||
        process.env.FRONTEND_URL ||
        "http://localhost:3000"
      ).replace(/\/+$/, "");

      const houseLabel =
        house?.houseCode ||
        targetBooking.houseCode ||
        targetBooking.houseId ||
        targetBooking.id;

      "Iam at payments.service - line 116 - createCheckoutSession - houseLabel: " +
          houseLabel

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
        success_url:
          dto.successUrl?.trim() ||
          `${clientUrl}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url:
          dto.cancelUrl?.trim() ||
          `${clientUrl}/booking/cancel?booking_id=${targetBooking.id}`,
      });
      console.log("Iam at payments.service - line 143 - createCheckoutSession - pass session: ")
      const paidAt = new Date();
      await this.db
        .update(bookingDetails)
        .set({
          stripeSessionId: session.id,
          paymentStatus: "paid",
          lastPaymentStatus: "Completed",
          lastPaymentDate: paidAt,
          paidAt,
          updatedAt: paidAt,
        })
        .where(eq(bookingDetails.id, targetBooking.id));
      console.log("Iam at payments.service - line 156 - createCheckoutSession - booking.details Updated ")
      return {
        id: session.id,
        url: session.url,
        sessionId: session.id,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const message =
        err instanceof Error ? err.message : "Failed to create checkout session";
      throw new InternalServerErrorException(message);
    }
  }

  async confirmCheckoutSession(sessionId: string) {
    try {
      const trimmedSessionId = sessionId?.trim();
      if (!trimmedSessionId) {
        throw new BadRequestException("sessionId is required");
      }

      const session =
        await this.stripe.checkout.sessions.retrieve(trimmedSessionId);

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

      const whereClause =
        Number.isSafeInteger(bookingIdFromMetadata) && bookingIdFromMetadata > 0
          ? eq(bookingDetails.id, bookingIdFromMetadata)
          : eq(bookingDetails.stripeSessionId, session.id);

      
      
      console.log("Iam at payments.service - line 193 -session.id: " + session.id);

      const [updatedBooking] = await this.db
        .update(bookingDetails)
        .set({
          stripeSessionId: session.id,
          updatedAt: new Date()      
        })
        .where(whereClause)
        .returning();

      if (!updatedBooking) {
        throw new NotFoundException(
          "Matching booking not found to update payment status"
        );
      }
      console.log("Iam at payments.service - line 213 - updatedBooking.id: " + updatedBooking.id);
      return {
        paid: true,
        paymentStatus: "paid",
        sessionId: session.id,
        bookingId: updatedBooking.id,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Failed to confirm checkout session";
      throw new InternalServerErrorException(message);
    }
  }
}