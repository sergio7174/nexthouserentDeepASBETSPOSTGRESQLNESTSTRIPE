// src/houses/houses.controller.ts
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
  CreateHouseDto,
  DeleteHouseImageDto,
  UpdateHouseBookedDto,
  UpdateHouseDto,
} from "./houses.dto";
import { HousesService, UploadedHouseFile } from "./houses.service";

const houseImageStorage = diskStorage({
  destination: join(process.cwd(), "uploads"),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `house-${uniqueSuffix}${extname(file.originalname || ".jpg")}`);
  },
});

@Controller("api/house")
export class HousesController {
  constructor(@Inject(HousesService) private readonly housesService: HousesService) {}

  @Post("createhouse")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor("image", { storage: houseImageStorage }))
  createHouse(
    @Body() dto: CreateHouseDto,
    @UploadedFile() file?: UploadedHouseFile
  ) {
    console.log("Im at house.controller line 46 - createhouse - UploadedHouseFile: "+file)
    return this.housesService.createHouse(dto, file);
  }

  @Post("delete-image")
  @HttpCode(HttpStatus.OK)
  deleteImage(@Body() dto: DeleteHouseImageDto) {
    return this.housesService.deleteImage(dto);
  }

  @Get("listAllHouses")
  listAllHouses() {
    return this.housesService.listAllHouses();
  }

  @Get("GetListAllHousesByOwnerId/:ownerId")
  listAllHousesByOwnerId(@Param("ownerId") ownerId: string) {
    console.log("Im at houses.controller line 61 - GetListAllHousesByOwnerId/:ownerId")
    console.log("Im at houses.controller line 62 - GetListAllHousesByOwnerId/:ownerId: "+ ownerId)
    return this.housesService.listAllHousesByOwnerId(ownerId);
  }

  @Get("listAllHousesBookedFalse")
  listAllHousesBookedFalse() {
    return this.housesService.listAllHousesBookedFalse();
  }

  @Get("listAllbyOwnerBfalse/:ownerId")
  listAllHousesByOwnerBookedFalse(@Param("ownerId") ownerId: string) {
    return this.housesService.listAllHousesByOwnerBookedFalse(ownerId);
  }

  @Get("listAllbyOwnerBtrue/:ownerId")
  listAllHousesByOwnerBookedTrue(@Param("ownerId") ownerId: string) {
    console.log("Im at houses.controller line 79 - GetListAllHousesByOwnerId/:ownerId")
    console.log("Im at houses.controller line 80 - GetListAllHousesByOwnerId/:ownerId: "+ ownerId)
    return this.housesService.listAllHousesByOwnerBookedTrue(ownerId);
  }

  @Get("get-single-House/:id")
  getSingleHouse(@Param("id") id: string) {
    return this.housesService.getSingleHouse(id);
  }

  @Delete("delete-house/:id")
  deleteHouse(@Param("id") id: string) {
    return this.housesService.deleteHouse(id);
  }

  @Put("update-house/:id")
  @UseInterceptors(FileInterceptor("image", { storage: houseImageStorage }))
  updateHouse(
    @Param("id") id: string,
    @Body() dto: UpdateHouseDto,
    @UploadedFile() file?: UploadedHouseFile
  ) {
    return this.housesService.updateHouse(id, dto, file);
  }

  @Put("update-housebooked/:id")
  @UseInterceptors(FileInterceptor("image", { storage: houseImageStorage }))
  updateHouseBooked(
    @Param("id") id: string,
    @Body() dto: UpdateHouseBookedDto
  ) {
    return this.housesService.updateHouseBooked(id, dto);
  }

  @Put("update-houseOLdImage/:id")
  updateHouseOldImage(@Param("id") id: string, @Body() dto: UpdateHouseDto) {
    return this.housesService.updateHouseOldImage(id, dto);
  }
}