import { Controller } from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { SegmentValidationError } from '../segment/domain/policies/segment-range';
import {
  HoldLegInput,
  HoldTripNotAvailableError,
  HoldTripNotFoundError,
  HoldSeatsService,
  InsufficientSeatsError,
  SeatTakenError,
} from './application/hold-seats.service';

interface HoldSeatsRequest {
  userId: string;
  passengerIds: string[];
  legs: HoldLegInput[];
  seat?: string;
  coach?: string;
  [key: string]: unknown;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REQUEST_FIELDS = new Set([
  'userId',
  'passengerIds',
  'legs',
  'seat',
  'coach',
]);
const LEG_FIELDS = new Set([
  'tripId',
  'seatClassId',
  'originStationId',
  'destinationStationId',
  'seat',
  'coach',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rejectUnknownFields(value: Record<string, unknown>, fields: Set<string>) {
  const unexpected = Object.keys(value).find((key) => !fields.has(key));
  if (unexpected) {
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message: `UNEXPECTED_FIELD:${unexpected}`,
    });
  }
}

function validateUuid(value: unknown, field: string): asserts value is string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message: `INVALID_ID:${field}`,
    });
  }
}

@Controller()
export class HoldController {
  constructor(private readonly holds: HoldSeatsService) {}

  @GrpcMethod('InventoryService', 'HoldSeats')
  async holdSeats(request: HoldSeatsRequest) {
    if (!isRecord(request)) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'INVALID_REQUEST',
      });
    }
    rejectUnknownFields(request, REQUEST_FIELDS);
    if (request.seat !== undefined || request.coach !== undefined) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'CLIENT_SEAT_SELECTION_NOT_ALLOWED',
      });
    }
    validateUuid(request.userId, 'user_id');

    if (
      !Array.isArray(request.passengerIds) ||
      request.passengerIds.length < 1 ||
      request.passengerIds.length > 4
    ) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'INVALID_PASSENGER_COUNT',
      });
    }
    const passengerIds = request.passengerIds;
    for (const [index, passengerId] of passengerIds.entries()) {
      validateUuid(passengerId, `passenger_ids[${index}]`);
    }
    if (new Set(passengerIds).size !== passengerIds.length) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'DUPLICATE_PASSENGER',
      });
    }

    if (!Array.isArray(request.legs) || request.legs.length === 0) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'INVALID_LEGS',
      });
    }
    const legs: HoldLegInput[] = request.legs.map((leg, index) => {
      if (!isRecord(leg)) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: `INVALID_LEG:${index}`,
        });
      }
      rejectUnknownFields(leg, LEG_FIELDS);
      if (leg.seat !== undefined || leg.coach !== undefined) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: 'CLIENT_SEAT_SELECTION_NOT_ALLOWED',
        });
      }
      const tripId = leg.tripId;
      const seatClassId = leg.seatClassId;
      const originStationId = leg.originStationId;
      const destinationStationId = leg.destinationStationId;
      validateUuid(tripId, `legs[${index}].tripId`);
      validateUuid(seatClassId, `legs[${index}].seatClassId`);
      validateUuid(originStationId, `legs[${index}].originStationId`);
      validateUuid(destinationStationId, `legs[${index}].destinationStationId`);
      return {
        tripId,
        seatClassId,
        originStationId,
        destinationStationId,
      };
    });

    try {
      const result = await this.holds.holdSeats(
        request.userId,
        passengerIds,
        legs,
      );
      const allocationLevel = (level: string) =>
        `SEAT_ALLOCATION_LEVEL_${level}`;
      return {
        ...result,
        seats: result.seats.map((seat) => ({
          ...seat,
          allocationLevel: allocationLevel(seat.allocationLevel),
        })),
        legs: result.legs.map((leg) => ({
          ...leg,
          allocationLevel: allocationLevel(leg.allocationLevel),
        })),
      };
    } catch (error) {
      if (error instanceof SegmentValidationError) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: error.code,
        });
      }
      if (error instanceof InsufficientSeatsError) {
        throw new RpcException({
          code: status.RESOURCE_EXHAUSTED,
          message: error.message,
        });
      }
      if (error instanceof SeatTakenError) {
        throw new RpcException({
          code: status.ABORTED,
          message: error.message,
        });
      }
      if (error instanceof HoldTripNotFoundError) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: error.message,
        });
      }
      if (error instanceof HoldTripNotAvailableError) {
        throw new RpcException({
          code: status.FAILED_PRECONDITION,
          message: error.message,
        });
      }
      throw error;
    }
  }
}
