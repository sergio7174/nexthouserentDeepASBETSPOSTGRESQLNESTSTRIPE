// src/payments/payments.controller.ts
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from "@nestjs/common";
import { CreateCheckoutSessionDto } from "./payments.dto";
import { PaymentsService } from "./payments.service";

@Controller("api/payments")
export class PaymentsController {
  constructor(
    @Inject(PaymentsService) private readonly paymentsService: PaymentsService
  ) {}

  @Post("create-checkout-session")
  @HttpCode(HttpStatus.OK)
  createCheckoutSession(@Body() dto: CreateCheckoutSessionDto) {
    console.log("Iam at payments.controller - line 22 - create-checkout-session ")
    return this.paymentsService.createCheckoutSession(dto);
  }
}