import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import type {
  CreateCoachClassRequest,
  DeleteResponse,
  EmptyRequest,
  IdRequest,
  CoachClassListResponse,
  CoachClassResponse,
  UpdateCoachClassRequest,
} from '@app/contracts/generated/catalog/messages.grpc.interfaces';
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from '../../../../../libs/contracts/src/catalog-message.mapper';
import { requireGrpcFields } from '../../grpc/require-grpc-fields';
import { CoachClassesService } from './coach-classes.service';

@Controller()
export class CoachClassesController {
  constructor(private readonly service: CoachClassesService) {}

  @GrpcMethod('CatalogService', 'CreateCoachClass')
  async createCoachClass(
    data: CreateCoachClassRequest,
    metadata: Metadata,
  ): Promise<CoachClassResponse> {
    requireGrpcFields(data, metadata, 'nameAr', 'nameEn');
    return toCatalogGrpcMessage(
      await this.service.create(toCatalogApplicationData(data)),
    );
  }

  @GrpcMethod('CatalogService', 'GetCoachClasses')
  async getCoachClasses(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<CoachClassListResponse> {
    return toCatalogGrpcMessage({ items: await this.service.findAll() });
  }

  @GrpcMethod('CatalogService', 'GetCoachClass')
  async getCoachClass(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<CoachClassResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.service.findOne(data.id));
  }

  @GrpcMethod('CatalogService', 'UpdateCoachClass')
  async updateCoachClass(
    data: UpdateCoachClassRequest,
    metadata: Metadata,
  ): Promise<CoachClassResponse> {
    requireGrpcFields(data, metadata, 'id');
    const { id, ...dto } = data;
    return toCatalogGrpcMessage(
      await this.service.update(id, toCatalogApplicationData(dto)),
    );
  }

  @GrpcMethod('CatalogService', 'DeleteCoachClass')
  async deleteCoachClass(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<DeleteResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.service.remove(data.id));
  }
}