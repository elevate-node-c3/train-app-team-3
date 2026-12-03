
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import type {
  CoachListResponse,
  CoachResponse,
  CreateCoachRequest,
  DeleteResponse,
  EmptyRequest,
  IdRequest,
  UpdateCoachRequest,
} from '@app/contracts/generated/catalog/messages.grpc.interfaces';
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from '../../../../../libs/contracts/src/catalog-message.mapper';
import { requireGrpcFields } from '../../grpc/require-grpc-fields';
import { CoachesService } from './coaches.service';

@Controller()
export class CoachesController {
  constructor(private readonly coachesService: CoachesService) {}

  @GrpcMethod('CatalogService', 'CreateCoach')
  async createCoach(
    data: CreateCoachRequest,
    metadata: Metadata,
  ): Promise<CoachResponse> {
    requireGrpcFields(
      data,
      metadata,
      'coachNumber',
      'trainId',
      'coachClassId',
      'coachLayoutId',
    );
    return toCatalogGrpcMessage(
      await this.coachesService.create(toCatalogApplicationData(data)),
    );
  }

  @GrpcMethod('CatalogService', 'GetCoaches')
  async getCoaches(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<CoachListResponse> {
    return toCatalogGrpcMessage({ items: await this.coachesService.findAll() });
  }

  @GrpcMethod('CatalogService', 'GetCoach')
  async getCoach(data: IdRequest, metadata: Metadata): Promise<CoachResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.coachesService.findOne(data.id));
  }

  @GrpcMethod('CatalogService', 'UpdateCoach')
  async updateCoach(
    data: UpdateCoachRequest,
    metadata: Metadata,
  ): Promise<CoachResponse> {
    requireGrpcFields(data, metadata, 'id');
    const { id, ...dto } = data;
    return toCatalogGrpcMessage(
      await this.coachesService.update(id, toCatalogApplicationData(dto)),
    );
  }

  @GrpcMethod('CatalogService', 'DeleteCoach')
  async deleteCoach(data: IdRequest, metadata: Metadata): Promise<DeleteResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(await this.coachesService.remove(data.id));
  }
}
