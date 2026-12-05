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
exports.BookingsController = void 0;
// src/bookings/bookings.controller.ts
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
const bookings_dto_1 = require("./bookings.dto");
const bookings_service_1 = require("./bookings.service");
const bookingImageStorage = (0, multer_1.diskStorage)({
    destination: (0, path_1.join)(process.cwd(), "uploads"),
    filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `booking-${uniqueSuffix}${(0, path_1.extname)(file.originalname || ".jpg")}`);
    },
});
let BookingsController = class BookingsController {
    bookingsService;
    constructor(bookingsService) {
        this.bookingsService = bookingsService;
    }
    createBooking(dto) {
        return this.bookingsService.createBooking(dto);
    }
    listAllBookingsByTenantId(tenantId) {
        return this.bookingsService.listAllBookingsByTenantId(tenantId);
    }
    listAllBookingsByOwnerId(ownerId) {
        console.log("Im at booking.controller line 53 - listAllBookingsByOwnerId/:ownerId: " + ownerId);
        return this.bookingsService.listAllBookingsByOwnerId(ownerId);
    }
    listAllBookings() {
        return this.bookingsService.listAllBookings();
    }
    deleteBooking(id) {
        return this.bookingsService.deleteBooking(id);
    }
    updateBooking(id, dto, file) {
        return this.bookingsService.updateBooking(id, dto, file);
    }
    getSingleBooking(id) {
        return this.bookingsService.getSingleBooking(id);
    }
    updateBookingHouseChecked(id, dto) {
        return this.bookingsService.updateBookingHouseChecked(id, dto);
    }
    createMaintenanceRequest(id, dto) {
        return this.bookingsService.createMaintenanceRequest(id, dto);
    }
    updateMaintenanceRequest(id, dto) {
        return this.bookingsService.updateMaintenanceRequest(id, dto);
    }
};
exports.BookingsController = BookingsController;
__decorate([
    (0, common_1.Post)("createbooking"),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bookings_dto_1.CreateBookingDto]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "createBooking", null);
__decorate([
    (0, common_1.Get)("listAllBookingsByTenantId/:tenantId"),
    __param(0, (0, common_1.Param)("tenantId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "listAllBookingsByTenantId", null);
__decorate([
    (0, common_1.Get)("listAllBookingsByOwnerId/:ownerId"),
    __param(0, (0, common_1.Param)("ownerId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "listAllBookingsByOwnerId", null);
__decorate([
    (0, common_1.Get)("listAllBookingsDocuments"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "listAllBookings", null);
__decorate([
    (0, common_1.Delete)("delete-Booking/:id"),
    __param(0, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "deleteBooking", null);
__decorate([
    (0, common_1.Put)("update-Booking/:id"),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: bookingImageStorage })),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bookings_dto_1.UpdateBookingDto, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "updateBooking", null);
__decorate([
    (0, common_1.Get)("get-single-Booking/:id"),
    __param(0, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "getSingleBooking", null);
__decorate([
    (0, common_1.Put)("updateBookinghousechecked/:id"),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: bookingImageStorage })),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bookings_dto_1.UpdateBookingHouseCheckedDto]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "updateBookingHouseChecked", null);
__decorate([
    (0, common_1.Put)("bookinghousecreatemaintreq/:id"),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: bookingImageStorage })),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bookings_dto_1.CreateBookingMaintReqDto]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "createMaintenanceRequest", null);
__decorate([
    (0, common_1.Put)("bookingupdatemaintreq/:id"),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: bookingImageStorage })),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bookings_dto_1.UpdateBookingMaintReqDto]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "updateMaintenanceRequest", null);
exports.BookingsController = BookingsController = __decorate([
    (0, common_1.Controller)("api/booking"),
    __param(0, (0, common_1.Inject)(bookings_service_1.BookingsService)),
    __metadata("design:paramtypes", [bookings_service_1.BookingsService])
], BookingsController);
