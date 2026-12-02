import {
  Body,
  Controller,
  Get,
  Inject,
  Injectable,
  OnModuleInit,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ClientGrpc } from "@nestjs/microservices";
import {
  CreateStationDto,
  SearchStationRecordsDto,
  UpdateAlternativeNamesDto,
  UpdateStationDto,
  UpdateStationStatusDto,
} from "../dtos/station.dto";
import { toCatalogGrpcMessage } from "libs/contracts/src/catalog-message.mapper";
import { UsePipes, ValidationPipe } from "@nestjs/common";
import { Authenticated } from "../../../common/decorators/authenticated.decorator";
import { Roles } from "../../../common/decorators/roles.decorator";
import { withCorrelationMetadata } from "../../../common/observability/correlation-metadata";
import { CatalogServiceClient } from "@app/contracts/generated/catalog/methods.grpc.interfaces";

@Controller("/stations")
@Authenticated()
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class StationsController implements OnModuleInit {
  private catalogService!: CatalogServiceClient;

  constructor(
    @Inject("CATALOG_PACKAGE")
    private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.catalogService = withCorrelationMetadata(
      this.client.getService<CatalogServiceClient>("CatalogService"),
    );
  }

  private toGrpcRequest<Payload>(payload: Payload) {
    return toCatalogGrpcMessage(payload);
  }
  // Stations

  @Post("/")
  @Roles("operator")
  createStation(@Body() dto: CreateStationDto) {
    return this.catalogService.createStation(this.toGrpcRequest(dto));
  }

  @Get("/")
  getStations() {
    return this.catalogService.getStations({});
  }

  @Get("/search")
  searchStations(@Query() dto: SearchStationRecordsDto) {
    return this.catalogService.searchStationRecords(this.toGrpcRequest(dto));
  }

  @Patch("/:id")
  @Roles("operator")
  updateStation(@Param("id") id: string, @Body() dto: UpdateStationDto) {
    return this.catalogService.updateStation(
      this.toGrpcRequest({ id, ...dto }),
    );
  }

  @Patch("/:id/alternative-names")
  @Roles("operator")
  updateAlternativeNames(
    @Param("id") id: string,
    @Body() dto: UpdateAlternativeNamesDto,
  ) {
    return this.catalogService.updateAlternativeNames(
      this.toGrpcRequest({ id, ...dto }),
    );
  }

  @Patch("/:id/status")
  @Roles("operator")
  updateStationStatus(
    @Param("id") id: string,
    @Body() dto: UpdateStationStatusDto,
  ) {
    return this.catalogService.updateStationStatus(
      this.toGrpcRequest({ id, ...dto }),
    );
  }
}
