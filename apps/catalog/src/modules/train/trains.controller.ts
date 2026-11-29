import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import type {
  CreateTrainRequest,
  DeleteResponse,
  EmptyRequest,
  IdRequest,
  TrainListResponse,
  TrainResponse,
  UpdateTrainRequest,
} from '@app/contracts/generated/catalog/messages.grpc.interfaces';
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from '../../../../../libs/contracts/src/catalog-message.mapper';
import { requireGrpcFields } from '../../grpc/require-grpc-fields';
import { TrainsService } from './trains.service';

@Controller()
export class TrainsController {
  constructor(private readonly trainsService: TrainsService) {}

  @GrpcMethod('CatalogService', 'CreateTrain')
  async createTrain(
    data: CreateTrainRequest,
    metadata: Metadata,
  ): Promise<TrainResponse> {
    requireGrpcFields(data, metadata, 'number', 'typeOfTrainId');
    return toCatalogGrpcMessage(
      await this.trainsService.create(toCatalogApplicationData(data)),
    );
  }

  @GrpcMethod('CatalogService', 'GetTrains')
  async getTrains(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<TrainListResponse> {
    return toCatalogGrpcMessage({ items: await this.trainsService.findAll() });
  }

  @GrpcMethod('CatalogService', 'GetTrain')
  async getTrain(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<TrainResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.trainsService.findOne(data.id));
  }

  @GrpcMethod('CatalogService', 'UpdateTrain')
  async updateTrain(
    data: UpdateTrainRequest,
    metadata: Metadata,
  ): Promise<TrainResponse> {
    requireGrpcFields(data, metadata, 'id');
    const { id, ...dto } = data;
    return toCatalogGrpcMessage(
      await this.trainsService.update(id, toCatalogApplicationData(dto)),
    );
  }

  @GrpcMethod('CatalogService', 'DeleteTrain')
  async deleteTrain(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<DeleteResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.trainsService.remove(data.id));
  }
}