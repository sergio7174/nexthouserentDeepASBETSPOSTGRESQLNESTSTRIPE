// src/auth/auth.controller.ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname, join } from "path";
import { LoginDto, SignUpDto } from "./auth.dto";
import { AuthService, UploadedAuthFile } from "./auth.service";

const authImageStorage = diskStorage({
  destination: join(process.cwd(), "uploads"),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `auth-${uniqueSuffix}${extname(file.originalname || ".jpg")}`);
  },
});

@Controller("api/auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Post("signUp")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor("image", { storage: authImageStorage }))
  signUp(@Body() dto: SignUpDto, @UploadedFile() file?: UploadedAuthFile) {
    return this.authService.signUp(dto, file);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    //console.log("Im at auth.controller line 40 - login")
    return this.authService.login(dto);
  }

  @Get("getoneadmin")
  getOneAdmin() {
    return this.authService.getOneAdmin();
  }
}