import { Controller } from "@nestjs/common";
import { GrpcMethod } from "@nestjs/microservices";
import { Metadata } from "@grpc/grpc-js";
import type {
  CreateStationRequest,
  EmptyRequest,
  GroupedStationListResponse,
  SearchStationRequest,
  StationListResponse,
  StationResponse,
  UpdateAlternativeNamesRequest,
  UpdateStationRequest,
  UpdateStationStatusRequest,
} from "@app/contracts/generated/catalog/messages.grpc.interfaces";
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from "../../../../../libs/contracts/src/catalog-message.mapper";
import { requireGrpcFields } from "../../grpc/require-grpc-fields";
import { StationsService } from "./stations.service";
import { Station } from "./domain/entities/station.entity";
import { CatalogLanguage, getCatalogLanguage } from "../../grpc/grpc-language";
import { serializeTimestamp } from "../../grpc/serialize-timestamp";

@Controller()
export class StationsController {
  constructor(private readonly stationsService: StationsService) {}

  private toResponse(station: Station, language: CatalogLanguage) {
    return {
      id: station.id,
      name: language === "ar" ? station.name_ar : station.name_en,
      name_en: station.name_en,
      name_ar: station.name_ar,
      address: station.address,
      is_active: station.isActive,
      city_id: station.cityId,
      governorate_id: station.city.governorateId,
      alternative_names: station.alternativeNames ?? [],
      created_at: serializeTimestamp(station.createdAt),
      updated_at: serializeTimestamp(station.updatedAt),
    };
  }

  @GrpcMethod("CatalogService", "CreateStation")
  async createStation(
    data: CreateStationRequest,
    metadata: Metadata,
  ): Promise<StationResponse> {
    requireGrpcFields(data, metadata, "address", "cityId", "nameAr", "nameEn");
    const language = getCatalogLanguage(metadata) ?? "en";
    return toCatalogGrpcMessage(
      this.toResponse(
        await this.stationsService.createStation(
          toCatalogApplicationData(data),
        ),
        language,
      ),
    );
  }

  @GrpcMethod("CatalogService", "GetStations")
  async getStations(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<GroupedStationListResponse> {
    const language = getCatalogLanguage(metadata) ?? "en";
    const governorates = await this.stationsService.getAllStation();
    return {
      governorates: governorates.map((governorate) => ({
        id: governorate.id,
        name: language === "ar" ? governorate.name_ar : governorate.name_en,
        stations: governorate.stations.map((station) =>
          toCatalogGrpcMessage(this.toResponse(station, language)),
        ),
      })),
    };
  }

  @GrpcMethod("CatalogService", "SearchStationRecords")
  async searchStations(
    data: SearchStationRequest,
    metadata: Metadata,
  ): Promise<StationListResponse> {
    requireGrpcFields(data, metadata, "q");
    const language = getCatalogLanguage(metadata) ?? "en";
    const stations = await this.stationsService.findByName(data.q, language);
    return toCatalogGrpcMessage({
      stations: stations.map((station) => this.toResponse(station, language)),
    });
  }

  @GrpcMethod("CatalogService", "UpdateStation")
  async updateStation(
    data: UpdateStationRequest,
    metadata: Metadata,
  ): Promise<StationResponse> {
    requireGrpcFields(data, metadata, "id");
    const language = getCatalogLanguage(metadata) ?? "en";
    const { id, ...updateData } = data;
    return toCatalogGrpcMessage(
      this.toResponse(
        await this.stationsService.updateStation(
          id,
          toCatalogApplicationData(updateData),
        ),
        language,
      ),
    );
  }

  @GrpcMethod("CatalogService", "UpdateAlternativeNames")
  async updateAlternativeNames(
    data: UpdateAlternativeNamesRequest,
    metadata: Metadata,
  ): Promise<StationResponse> {
    requireGrpcFields(data, metadata, "id", "alternativeNames");
    const language = getCatalogLanguage(metadata) ?? "en";
    return toCatalogGrpcMessage(
      this.toResponse(
        await this.stationsService.updateAlternativeNames(
          data.id,
          data.alternativeNames,
        ),
        language,
      ),
    );
  }

  @GrpcMethod("CatalogService", "UpdateStationStatus")
  async updateStationStatus(
    data: UpdateStationStatusRequest,
    metadata: Metadata,
  ): Promise<StationResponse> {
    requireGrpcFields(data, metadata, "id", "isActive");
    const language = getCatalogLanguage(metadata) ?? "en";
    return toCatalogGrpcMessage(
      this.toResponse(
        await this.stationsService.updateStatus(data.id, data.isActive),
        language,
      ),
    );
  }
}
