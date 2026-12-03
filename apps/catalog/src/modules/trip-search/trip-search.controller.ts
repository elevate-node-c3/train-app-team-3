import { Controller } from "@nestjs/common";
import { GrpcMethod } from "@nestjs/microservices";
import { Metadata } from "@grpc/grpc-js";

import { TripSearchService } from "./trip-search.service";
import {
  SearchTripsRequest,
  SearchTripsResponse,
} from "@app/contracts/generated/catalog/messages.grpc.interfaces";
import { getCatalogLanguage } from "../../grpc/grpc-language";

@Controller()
export class TripSearchController {
  constructor(private readonly tripSearchService: TripSearchService) {}

  @GrpcMethod("CatalogService", "SearchTrips")
  searchTrips(
    request: SearchTripsRequest,
    metadata: Metadata,
  ): Promise<SearchTripsResponse> {
    const language = getCatalogLanguage(metadata);
    return this.tripSearchService.search(
      language ? { ...request, language } : request,
    );
  }
}
