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
exports.UsersController = void 0;
// src/users/users.controller.ts
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
const users_dto_1 = require("./users.dto");
const users_service_1 = require("./users.service");
const userImageStorage = (0, multer_1.diskStorage)({
    destination: (0, path_1.join)(process.cwd(), "uploads"),
    filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `user-${uniqueSuffix}${(0, path_1.extname)(file.originalname || ".jpg")}`);
    },
});
let UsersController = class UsersController {
    usersService;
    constructor(usersService) {
        this.usersService = usersService;
    }
    deleteImage(dto) {
        return this.usersService.deleteImage(dto);
    }
    getAllUsers() {
        return this.usersService.getAllUsers();
    }
    getUserEmailCheck(uemail) {
        return this.usersService.getUserEmailCheck(uemail);
    }
    getUserById(userid) {
        return this.usersService.getUserById(userid);
    }
    updateUserById(userid, dto) {
        return this.usersService.updateUserById(userid, dto);
    }
    updateUserByIdNewImage(userid, dto, file) {
        return this.usersService.updateUserByIdNewImage(userid, dto, file);
    }
    updatePassword(id, dto) {
        return this.usersService.updatePassword(id, dto);
    }
    getProfileData(userid) {
        return this.usersService.getProfileData(userid);
    }
    deleteUser(id) {
        return this.usersService.deleteUser(id);
    }
};
exports.UsersController = UsersController;
__decorate([
    (0, common_1.Post)("delete-image"),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [users_dto_1.DeleteUserImageDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "deleteImage", null);
__decorate([
    (0, common_1.Get)("getallusers"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "getAllUsers", null);
__decorate([
    (0, common_1.Get)("uemailcheck/:uemail"),
    __param(0, (0, common_1.Param)("uemail")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "getUserEmailCheck", null);
__decorate([
    (0, common_1.Get)("getuserbyid/:userid"),
    __param(0, (0, common_1.Param)("userid")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "getUserById", null);
__decorate([
    (0, common_1.Put)("updateuser/:userid"),
    __param(0, (0, common_1.Param)("userid")),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, users_dto_1.UpdateUserDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateUserById", null);
__decorate([
    (0, common_1.Put)("updateuserNewImage/:userid"),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: userImageStorage })),
    __param(0, (0, common_1.Param)("userid")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, users_dto_1.UpdateUserDto, Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateUserByIdNewImage", null);
__decorate([
    (0, common_1.Put)("updatepassword/:id"),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, users_dto_1.UpdatePasswordDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updatePassword", null);
__decorate([
    (0, common_1.Get)("profile/:userid"),
    __param(0, (0, common_1.Param)("userid")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "getProfileData", null);
__decorate([
    (0, common_1.Delete)("delete-user/:id"),
    __param(0, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "deleteUser", null);
exports.UsersController = UsersController = __decorate([
    (0, common_1.Controller)("api/user"),
    __param(0, (0, common_1.Inject)(users_service_1.UsersService)),
    __metadata("design:paramtypes", [users_service_1.UsersService])
], UsersController);
