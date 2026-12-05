// src/metrics/metrics.controller.ts
import { Controller, Get, Inject, Query } from "@nestjs/common";
import {
  ListMetricsQueryDto,
  MaintenanceMetricsQueryDto,
} from "./metrics.dto";
import { MetricsService } from "./metrics.service";

@Controller("api/metrics")
export class MetricsController {
  constructor(@Inject(MetricsService) private readonly metricsService: MetricsService) {}

  @Get()
  getDashboardStats() {
    return this.metricsService.getDashboardStats();
  }

  @Get("latest-created")
  getLatestCreatedHouses(@Query() query: ListMetricsQueryDto) {
    return this.metricsService.getLatestCreatedHouses(query);
  }

  @Get("latest-booked")
  getLatestBookedHouses(@Query() query: ListMetricsQueryDto) {
    return this.metricsService.getLatestBookedHouses(query);
  }

  @Get("latest-maintenance")
  getLatestMaintenanceRequests(@Query() query: MaintenanceMetricsQueryDto) {
    return this.metricsService.getLatestMaintenanceRequests(query);
  }

  @Get("all-maintenance-request")
  getAllMaintenanceRequests(@Query() query: MaintenanceMetricsQueryDto) {
    return this.metricsService.getAllMaintenanceRequests(query);
  }
}