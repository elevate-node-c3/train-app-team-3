import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';
import { HoldSeatsService } from './application/hold-seats.service';
import { HoldController } from './hold.controller';

const userId = '11111111-1111-4111-8111-111111111111';
const passengerId = '22222222-2222-4222-8222-222222222222';
const leg = {
  tripId: '33333333-3333-4333-8333-333333333333',
  seatClassId: '44444444-4444-4444-8444-444444444444',
  originStationId: '55555555-5555-4555-8555-555555555555',
  destinationStationId: '66666666-6666-4666-8666-666666666666',
};

describe('HoldController', () => {
  let holdSeats: jest.Mock;
  let controller: HoldController;

  beforeEach(() => {
    holdSeats = jest.fn();
    controller = new HoldController({
      holdSeats,
    } as unknown as HoldSeatsService);
  });

  it.each([
    ['seat', { seat: '12' }],
    ['coach', { coach: '5' }],
  ])('rejects a client-selected %s', async (_field, selection) => {
    let caught: unknown;
    try {
      await controller.holdSeats({
        userId,
        passengerIds: [passengerId],
        legs: [leg],
        ...selection,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RpcException);
    expect((caught as RpcException).getError()).toMatchObject({
      code: status.INVALID_ARGUMENT,
      message: 'CLIENT_SEAT_SELECTION_NOT_ALLOWED',
    });
    expect(holdSeats).not.toHaveBeenCalled();
  });

  it('rejects a seat or coach attached to an individual leg', async () => {
    const legWithSeat = { ...leg, seat: '12' };
    await expect(
      controller.holdSeats({
        userId,
        passengerIds: [passengerId],
        legs: [legWithSeat],
      }),
    ).rejects.toBeInstanceOf(RpcException);

    expect(holdSeats).not.toHaveBeenCalled();
  });

  it('returns the per-leg split outcome and bilingual notice in the hold response', async () => {
    holdSeats.mockResolvedValue({
      holdId: '77777777-7777-4777-8777-777777777777',
      expiresAt: '2026-12-07T12:00:00.000Z',
      seats: [
        {
          passengerId,
          tripId: leg.tripId,
          legIndex: 0,
          coach: '5',
          seat: '44',
          allocationLevel: 'SPLIT',
        },
      ],
      legs: [
        {
          tripId: leg.tripId,
          originStationId: leg.originStationId,
          destinationStationId: leg.destinationStationId,
          allocationLevel: 'SPLIT',
          splitNotice: {
            code: 'GROUP_SEATS_SPLIT',
            messageEn: 'Your group has been split across coaches.',
            messageAr: 'تم توزيع مجموعتك على أكثر من عربة.',
          },
        },
      ],
    });

    const response = await controller.holdSeats({
      userId,
      passengerIds: [passengerId],
      legs: [leg],
    });

    expect(response.seats[0].allocationLevel).toBe(
      'SEAT_ALLOCATION_LEVEL_SPLIT',
    );
    expect(response.legs[0]).toMatchObject({
      allocationLevel: 'SEAT_ALLOCATION_LEVEL_SPLIT',
      splitNotice: {
        code: 'GROUP_SEATS_SPLIT',
        messageEn: 'Your group has been split across coaches.',
        messageAr: 'تم توزيع مجموعتك على أكثر من عربة.',
      },
    });
  });
});
