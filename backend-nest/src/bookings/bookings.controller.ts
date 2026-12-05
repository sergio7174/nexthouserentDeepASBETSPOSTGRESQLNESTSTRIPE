// src/bookings/bookings.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname, join } from "path";
import {
  CreateBookingDto,
  CreateBookingMaintReqDto,
  UpdateBookingDto,
  UpdateBookingHouseCheckedDto,
  UpdateBookingMaintReqDto,
} from "./bookings.dto";
import { BookingsService, UploadedBookingFile } from "./bookings.service";

const bookingImageStorage = diskStorage({
  destination: join(process.cwd(), "uploads"),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `booking-${uniqueSuffix}${extname(file.originalname || ".jpg")}`);
  },
});

@Controller("api/booking")
export class BookingsController {
  constructor(@Inject(BookingsService) private readonly bookingsService: BookingsService) {}

  @Post("createbooking")
  @HttpCode(HttpStatus.OK)
  createBooking(@Body() dto: CreateBookingDto) {
    return this.bookingsService.createBooking(dto);
  }

  @Get("listAllBookingsByTenantId/:tenantId")
  listAllBookingsByTenantId(@Param("tenantId") tenantId: string) {
    return this.bookingsService.listAllBookingsByTenantId(tenantId);
  }

  @Get("listAllBookingsByOwnerId/:ownerId")
  listAllBookingsByOwnerId(@Param("ownerId") ownerId: string) {
    console.log("Im at booking.controller line 53 - listAllBookingsByOwnerId/:ownerId: "+ ownerId)
    
    return this.bookingsService.listAllBookingsByOwnerId(ownerId);
  }

  @Get("listAllBookingsDocuments")
  listAllBookings() {
    return this.bookingsService.listAllBookings();
  }

  @Delete("delete-Booking/:id")
  deleteBooking(@Param("id") id: string) {
    return this.bookingsService.deleteBooking(id);
  }

  @Put("update-Booking/:id")
  @UseInterceptors(FileInterceptor("image", { storage: bookingImageStorage }))
  updateBooking(
    @Param("id") id: string,
    @Body() dto: UpdateBookingDto,
    @UploadedFile() file?: UploadedBookingFile
  ) {
    return this.bookingsService.updateBooking(id, dto, file);
  }

  @Get("get-single-Booking/:id")
  getSingleBooking(@Param("id") id: string) {
    return this.bookingsService.getSingleBooking(id);
  }

  @Put("updateBookinghousechecked/:id")
  @UseInterceptors(FileInterceptor("image", { storage: bookingImageStorage }))
  updateBookingHouseChecked(
    @Param("id") id: string,
    @Body() dto: UpdateBookingHouseCheckedDto
  ) {
    return this.bookingsService.updateBookingHouseChecked(id, dto);
  }

  @Put("bookinghousecreatemaintreq/:id")
  @UseInterceptors(FileInterceptor("image", { storage: bookingImageStorage }))
  createMaintenanceRequest(
    @Param("id") id: string,
    @Body() dto: CreateBookingMaintReqDto
  ) {
    return this.bookingsService.createMaintenanceRequest(id, dto);
  }

  @Put("bookingupdatemaintreq/:id")
  @UseInterceptors(FileInterceptor("image", { storage: bookingImageStorage }))
  updateMaintenanceRequest(
    @Param("id") id: string,
    @Body() dto: UpdateBookingMaintReqDto
  ) {
    return this.bookingsService.updateMaintenanceRequest(id, dto);
  }
}