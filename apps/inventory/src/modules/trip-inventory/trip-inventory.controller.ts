import { Controller } from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { TripInventoryService } from './application/trip-inventory.service';
import { SegmentValidationError } from '../segment/domain/policies/segment-range';

interface GetAvailabilityRequest {
  tripId: string;
  seatClassId: string;
  originStationId: string;
  destinationStationId: string;
}

interface GetAvailabilityResponse {
  availableSeats: number;
}

@Controller()
export class TripInventoryController {
  constructor(private readonly inventory: TripInventoryService) {}

  @GrpcMethod('InventoryService', 'GetAvailability')
  async getAvailability(
    request: GetAvailabilityRequest,
  ): Promise<GetAvailabilityResponse> {
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    for (const [field, value] of [
      ['trip_id', request.tripId],
      ['seat_class_id', request.seatClassId],
    ] as const) {
      if (!uuidPattern.test(value)) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: `${field}: INVALID_ID`,
        });
      }
    }

    try {
      const availability = await this.inventory.getAvailability({
        tripIds: [request.tripId],
        seatClassId: request.seatClassId,
        originStationId: request.originStationId,
        destinationStationId: request.destinationStationId,
      });
      return { availableSeats: availability.get(request.tripId) ?? 0 };
    } catch (error) {
      if (error instanceof SegmentValidationError) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: error.code,
        });
      }
      throw error;
    }
  }
}
