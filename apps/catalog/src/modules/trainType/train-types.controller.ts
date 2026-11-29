import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import type {
  CreateTrainTypeRequest,
  DeleteResponse,
  EmptyRequest,
  IdRequest,
  TrainTypeListResponse,
  TrainTypeResponse,
  UpdateTrainTypeRequest,
} from '@app/contracts/generated/catalog/messages.grpc.interfaces';
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from '../../../../../libs/contracts/src/catalog-message.mapper';
import { requireGrpcFields } from '../../grpc/require-grpc-fields';
import { TrainTypesService } from './train-types.service';

@Controller()
export class TrainTypesController {
  constructor(private readonly service: TrainTypesService) {}

  @GrpcMethod('CatalogService', 'CreateTrainType')
  async createTrainType(
    data: CreateTrainTypeRequest,
    metadata: Metadata,
  ): Promise<TrainTypeResponse> {
    requireGrpcFields(data, metadata, 'nameAr', 'nameEn');
    return toCatalogGrpcMessage(
      await this.service.create(toCatalogApplicationData(data)),
    );
  }

  @GrpcMethod('CatalogService', 'GetTrainTypes')
  async getTrainTypes(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<TrainTypeListResponse> {
    return toCatalogGrpcMessage({ items: await this.service.findAll() });
  }

  @GrpcMethod('CatalogService', 'GetTrainType')
  async getTrainType(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<TrainTypeResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.service.findOne(data.id));
  }

  @GrpcMethod('CatalogService', 'UpdateTrainType')
  async updateTrainType(
    data: UpdateTrainTypeRequest,
    metadata: Metadata,
  ): Promise<TrainTypeResponse> {
    requireGrpcFields(data, metadata, 'id');
    const { id, ...dto } = data;
    return toCatalogGrpcMessage(
      await this.service.update(id, toCatalogApplicationData(dto)),
    );
  }

  @GrpcMethod('CatalogService', 'DeleteTrainType')
  async deleteTrainType(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<DeleteResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.service.remove(data.id));
  }
}