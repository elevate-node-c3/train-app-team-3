import { status } from "@grpc/grpc-js";

import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Inject,
  OnModuleInit,
  Query,
  ServiceUnavailableException,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { ClientGrpc } from "@nestjs/microservices";
import { firstValueFrom, TimeoutError, timeout } from "rxjs";
import { toCatalogGrpcMessage } from "libs/contracts/src/catalog-message.mapper";
import { Authenticated } from "../../../common/decorators/authenticated.decorator";
import { withCorrelationMetadata } from "../../../common/observability/correlation-metadata";
import { VerifiedSearchGuard } from "../../../common/guards/verified-search.guard";
import { CATALOG_GRPC_DEADLINE_MS } from "../../../clients/catalog/catalog-client.module";
import { SearchTripsDto } from "../dtos/trip-search.dto";
import { CatalogServiceClient } from "@app/contracts/generated/catalog/methods.grpc.interfaces";

@Controller("trips")
@Authenticated()
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class TripSearchController implements OnModuleInit {
  private catalogService!: CatalogServiceClient;
  constructor(@Inject("CATALOG_PACKAGE") private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.catalogService = withCorrelationMetadata(
      this.client.getService<CatalogServiceClient>("CatalogService"),
    );
  }

  private toGrpcRequest<Payload>(payload: Payload) {
    return toCatalogGrpcMessage(payload);
  }

  private getSearchLanguage(acceptLanguage?: string): "ar" | "en" {
    const firstLanguage = acceptLanguage
      ?.split(",")[0]
      ?.trim()
      .split(";")[0]
      ?.split("-")[0]
      ?.toLowerCase();
    if (!firstLanguage || firstLanguage === "en") return "en";
    if (firstLanguage === "ar") return "ar";
    throw new BadRequestException(
      "accept-language must request either en or ar.",
    );
  }

  @Get("search")
  @UseGuards(VerifiedSearchGuard)
  async search(
    @Query() dto: SearchTripsDto,
    @Headers("accept-language") acceptLanguage?: string,
  ) {
    try {
      return await firstValueFrom(
        this.catalogService
          .searchTrips({
            ...this.toGrpcRequest(dto),
            language: this.getSearchLanguage(acceptLanguage),
          })
            .pipe(timeout({ first: CATALOG_GRPC_DEADLINE_MS })),
      );
    } catch (error) {
      if (
        error instanceof TimeoutError ||
        (typeof error === "object" &&
          error !== null &&
          "code" in error &&
            (error.code === status.UNAVAILABLE ||
              error.code === status.DEADLINE_EXCEEDED))
      ) {
        throw new ServiceUnavailableException({
          code: "SEARCH_UNAVAILABLE",
          message: "Search unavailable. Try again.",
        });
      }
      throw error;
    }
  }
}
