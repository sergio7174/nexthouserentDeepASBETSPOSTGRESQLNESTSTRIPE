// src/users/users.controller.ts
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
  DeleteUserImageDto,
  UpdatePasswordDto,
  UpdateUserDto,
} from "./users.dto";
import { UploadedUserFile, UsersService } from "./users.service";

const userImageStorage = diskStorage({
  destination: join(process.cwd(), "uploads"),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `user-${uniqueSuffix}${extname(file.originalname || ".jpg")}`);
  },
});

@Controller("api/user")
export class UsersController {
  constructor(@Inject(UsersService) private readonly usersService: UsersService) {}

  @Post("delete-image")
  @HttpCode(HttpStatus.OK)
  deleteImage(@Body() dto: DeleteUserImageDto) {
    return this.usersService.deleteImage(dto);
  }

  @Get("getallusers")
  getAllUsers() {
    return this.usersService.getAllUsers();
  }

  @Get("uemailcheck/:uemail")
  getUserEmailCheck(@Param("uemail") uemail: string) {
    return this.usersService.getUserEmailCheck(uemail);
  }

  @Get("getuserbyid/:userid")
  getUserById(@Param("userid") userid: string) {
    return this.usersService.getUserById(userid);
  }

  @Put("updateuser/:userid")
  updateUserById(@Param("userid") userid: string, @Body() dto: UpdateUserDto) {
    return this.usersService.updateUserById(userid, dto);
  }

  @Put("updateuserNewImage/:userid")
  @UseInterceptors(FileInterceptor("image", { storage: userImageStorage }))
  updateUserByIdNewImage(
    @Param("userid") userid: string,
    @Body() dto: UpdateUserDto,
    @UploadedFile() file?: UploadedUserFile
  ) {
    return this.usersService.updateUserByIdNewImage(userid, dto, file);
  }

  @Put("updatepassword/:id")
  updatePassword(@Param("id") id: string, @Body() dto: UpdatePasswordDto) {
    return this.usersService.updatePassword(id, dto);
  }

  @Get("profile/:userid")
  getProfileData(@Param("userid") userid: string) {
    return this.usersService.getProfileData(userid);
  }

  @Delete("delete-user/:id")
  deleteUser(@Param("id") id: string) {
    return this.usersService.deleteUser(id);
  }
}