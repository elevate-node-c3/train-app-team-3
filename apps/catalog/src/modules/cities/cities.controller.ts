import { Controller } from "@nestjs/common";
import { GrpcMethod } from "@nestjs/microservices";
import { Metadata } from "@grpc/grpc-js";
import type {
  CityListResponse,
  CityResponse,
  CreateCityRequest,
  EmptyRequest,
  IdRequest,
  UpdateCityRequest,
} from "@app/contracts/generated/catalog/messages.grpc.interfaces";
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from "../../../../../libs/contracts/src/catalog-message.mapper";
import { requireGrpcFields } from "../../grpc/require-grpc-fields";
import { City } from "./domain/entities/city.entity";
import { CitiesService } from "./cities.service";
import { serializeTimestamp } from "../../grpc/serialize-timestamp";

@Controller()
export class CitiesController {
  constructor(private readonly citiesService: CitiesService) {}

  private toResponse(city: City) {
    return {
      id: city.id,
      name_ar: city.name_ar,
      name_en: city.name_en,
      governorate_id: city.governorateId,
      governorate_name_ar: city.governorate.name_ar,
      governorate_name_en: city.governorate.name_en,
      created_at: serializeTimestamp(city.createdAt),
      updated_at: serializeTimestamp(city.updatedAt),
    };
  }

  @GrpcMethod("CatalogService", "CreateCity")
  async createCity(
    data: CreateCityRequest,
    metadata: Metadata,
  ): Promise<CityResponse> {
    requireGrpcFields(data, metadata, "nameAr", "nameEn", "governorateId");
    return toCatalogGrpcMessage(
      this.toResponse(
        await this.citiesService.create(toCatalogApplicationData(data)),
      ),
    );
  }

  @GrpcMethod("CatalogService", "GetCities")
  async getCities(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<CityListResponse> {
    const cities = await this.citiesService.findAll();
    return toCatalogGrpcMessage({
      cities: cities.map((city) => this.toResponse(city)),
    });
  }

  @GrpcMethod("CatalogService", "GetCityById")
  async getCityById(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<CityResponse> {
    requireGrpcFields(data, metadata, "id");
    return toCatalogGrpcMessage(
      this.toResponse(await this.citiesService.findById(data.id)),
    );
  }

  @GrpcMethod("CatalogService", "UpdateCity")
  async updateCity(
    data: UpdateCityRequest,
    metadata: Metadata,
  ): Promise<CityResponse> {
    requireGrpcFields(data, metadata, "id");
    const { id, ...update } = data;
    return toCatalogGrpcMessage(
      this.toResponse(
        await this.citiesService.update(id, toCatalogApplicationData(update)),
      ),
    );
  }
}
