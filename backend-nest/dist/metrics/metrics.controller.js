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
exports.MetricsController = void 0;
// src/metrics/metrics.controller.ts
const common_1 = require("@nestjs/common");
const metrics_dto_1 = require("./metrics.dto");
const metrics_service_1 = require("./metrics.service");
let MetricsController = class MetricsController {
    metricsService;
    constructor(metricsService) {
        this.metricsService = metricsService;
    }
    getDashboardStats() {
        return this.metricsService.getDashboardStats();
    }
    getLatestCreatedHouses(query) {
        return this.metricsService.getLatestCreatedHouses(query);
    }
    getLatestBookedHouses(query) {
        return this.metricsService.getLatestBookedHouses(query);
    }
    getLatestMaintenanceRequests(query) {
        return this.metricsService.getLatestMaintenanceRequests(query);
    }
    getAllMaintenanceRequests(query) {
        return this.metricsService.getAllMaintenanceRequests(query);
    }
};
exports.MetricsController = MetricsController;
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MetricsController.prototype, "getDashboardStats", null);
__decorate([
    (0, common_1.Get)("latest-created"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [metrics_dto_1.ListMetricsQueryDto]),
    __metadata("design:returntype", void 0)
], MetricsController.prototype, "getLatestCreatedHouses", null);
__decorate([
    (0, common_1.Get)("latest-booked"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [metrics_dto_1.ListMetricsQueryDto]),
    __metadata("design:returntype", void 0)
], MetricsController.prototype, "getLatestBookedHouses", null);
__decorate([
    (0, common_1.Get)("latest-maintenance"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [metrics_dto_1.MaintenanceMetricsQueryDto]),
    __metadata("design:returntype", void 0)
], MetricsController.prototype, "getLatestMaintenanceRequests", null);
__decorate([
    (0, common_1.Get)("all-maintenance-request"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [metrics_dto_1.MaintenanceMetricsQueryDto]),
    __metadata("design:returntype", void 0)
], MetricsController.prototype, "getAllMaintenanceRequests", null);
exports.MetricsController = MetricsController = __decorate([
    (0, common_1.Controller)("api/metrics"),
    __param(0, (0, common_1.Inject)(metrics_service_1.MetricsService)),
    __metadata("design:paramtypes", [metrics_service_1.MetricsService])
], MetricsController);
