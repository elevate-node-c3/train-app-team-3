
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import type {
  CreateGovernorateRequest,
  EmptyRequest,
  GetGovernorateByIdRequest,
  GovernorateListResponse,
  GovernorateResponse,
  UpdateGovernorateRequest,
} from '@app/contracts/generated/catalog/messages.grpc.interfaces';
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from '../../../../../libs/contracts/src/catalog-message.mapper';
import { requireGrpcFields } from '../../grpc/require-grpc-fields';
import { GovernoratesService } from './governorates.service';
import { Governorate } from './domain/entities/governorate.entity';
import { serializeTimestamp } from '../../grpc/serialize-timestamp';

@Controller()
export class GovernoratesController {
  constructor(private readonly governoratesService: GovernoratesService) {}

  private toResponse(governorate: Governorate) {
    return {
      id: governorate.id,
      name_ar: governorate.name_ar,
      name_en: governorate.name_en,
      created_at: serializeTimestamp(governorate.createdAt),
      updated_at: serializeTimestamp(governorate.updatedAt),
    };
  }

  @GrpcMethod('CatalogService', 'CreateGovernorate')
  async createGovernorate(
    data: CreateGovernorateRequest,
    metadata: Metadata,
  ): Promise<GovernorateResponse> {
    requireGrpcFields(data, metadata, 'nameAr', 'nameEn');
    const governorate = await this.governoratesService.create(
      toCatalogApplicationData(data),
    );
    return toCatalogGrpcMessage(this.toResponse(governorate));
  }

  @GrpcMethod('CatalogService', 'GetGovernorates')
  async getGovernorates(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<GovernorateListResponse> {
    const governorates = await this.governoratesService.findAll();
    return toCatalogGrpcMessage({
      governorates: governorates.map((governorate) =>
        this.toResponse(governorate),
      ),
    });
  }

  @GrpcMethod('CatalogService', 'GetGovernorateById')
  async getGovernorateById(
    data: GetGovernorateByIdRequest,
    metadata: Metadata,
  ): Promise<GovernorateResponse> {
    requireGrpcFields(data, metadata, 'id');
    const governorate = await this.governoratesService.findById(data.id);
    return toCatalogGrpcMessage(this.toResponse(governorate));
  }

  @GrpcMethod('CatalogService', 'UpdateGovernorate')
  async updateGovernorate(
    data: UpdateGovernorateRequest,
    metadata: Metadata,
  ): Promise<GovernorateResponse> {
    requireGrpcFields(data, metadata, 'id');
    const { id, ...update } = data;
    const governorate = await this.governoratesService.update(
      id,
      toCatalogApplicationData(update),
    );
    return toCatalogGrpcMessage(this.toResponse(governorate));
  }
}
