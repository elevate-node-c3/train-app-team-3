import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Metadata } from '@grpc/grpc-js';
import type {
  DeleteResponse,
  EmptyRequest,
  IdRequest,
  OperationResponse,
  PublishTimetableRequest,
  TimetableListResponse,
  TimetableResponse,
  UpdateTimetableRequest,
  CreateTimetableRequest,
} from '@app/contracts/generated/catalog/messages.grpc.interfaces';
import {
  toCatalogApplicationData,
  toCatalogGrpcMessage,
} from '../../../../../libs/contracts/src/catalog-message.mapper';
import { requireGrpcFields } from '../../grpc/require-grpc-fields';
import { TimetablesService } from './timetables.service';

@Controller()
export class TimetablesController {
  constructor(private readonly timetablesService: TimetablesService) {}

  @GrpcMethod('CatalogService', 'CreateTimetable')
  async createTimetable(
    data: CreateTimetableRequest,
    metadata: Metadata,
  ): Promise<TimetableResponse> {
    requireGrpcFields(
      data,
      metadata,
      'departureTime',
      'effectiveFrom',
      'effectiveTo',
      'workingDays',
      'status',
      'trainId',
    );
    return toCatalogGrpcMessage(
      await this.timetablesService.create(toCatalogApplicationData(data)),
    );
  }

  @GrpcMethod('CatalogService', 'GetTimetables')
  async getTimetables(
    _data: EmptyRequest,
    metadata: Metadata,
  ): Promise<TimetableListResponse> {
    return toCatalogGrpcMessage({
      items: await this.timetablesService.findAll(),
    });
  }

  @GrpcMethod('CatalogService', 'GetTimetable')
  async getTimetable(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<TimetableResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(
      await this.timetablesService.findOne(data.id),
    );
  }

  @GrpcMethod('CatalogService', 'UpdateTimetable')
  async updateTimetable(
    data: UpdateTimetableRequest,
    metadata: Metadata,
  ): Promise<TimetableResponse> {
    requireGrpcFields(data, metadata, 'id');
    const { id, ...dto } = data;
    return toCatalogGrpcMessage(
      await this.timetablesService.update(
        id,
        toCatalogApplicationData(dto),
      ),
    );
  }

  @GrpcMethod('CatalogService', 'DeleteTimetable')
  async deleteTimetable(
    data: IdRequest,
    metadata: Metadata,
  ): Promise<DeleteResponse> {
    requireGrpcFields(data, metadata, 'id');
    return toCatalogGrpcMessage(
      await this.timetablesService.remove(data.id),
    );
  }

  @GrpcMethod('CatalogService', 'PublishTimetable')
  async publishTimetable(
    data: PublishTimetableRequest,
    metadata: Metadata,
  ): Promise<OperationResponse> {
    requireGrpcFields(data, metadata, 'timetableId');
    await this.timetablesService.publish(data.timetableId);
    return { success: true };
  }
}