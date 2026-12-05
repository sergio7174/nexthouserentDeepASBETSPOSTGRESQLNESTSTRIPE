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
exports.PaymentsController = void 0;
// src/payments/payments.controller.ts
const common_1 = require("@nestjs/common");
const payments_dto_1 = require("./payments.dto");
const payments_service_1 = require("./payments.service");
let PaymentsController = class PaymentsController {
    paymentsService;
    constructor(paymentsService) {
        this.paymentsService = paymentsService;
    }
    createCheckoutSession(dto) {
        console.log("Iam at payments.controller - line 22 - create-checkout-session ");
        return this.paymentsService.createCheckoutSession(dto);
    }
};
exports.PaymentsController = PaymentsController;
__decorate([
    (0, common_1.Post)("create-checkout-session"),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [payments_dto_1.CreateCheckoutSessionDto]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "createCheckoutSession", null);
exports.PaymentsController = PaymentsController = __decorate([
    (0, common_1.Controller)("api/payments"),
    __param(0, (0, common_1.Inject)(payments_service_1.PaymentsService)),
    __metadata("design:paramtypes", [payments_service_1.PaymentsService])
], PaymentsController);
