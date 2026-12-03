import { BadRequestException } from '@nestjs/common';
import { OutboxEncryptionService } from 'libs/outbox/outbox-encryption.service';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Fare } from '../../../fare/infrastructure/entities/fare.typeorm.entity';
import { CoachOrmEntity } from '../../../coach/infrastructure/entities/coach.typeorm.entity';
import { TimeTableStopOrmEntity } from '../../../timetableStops/infrastructure/entities/timetable-stop.typeorm.entity';
import { TimetableOrmEntity } from '../entities/timetable.typeorm.entity';
import { TypeOrmTimetableRepository } from './timetables.typeorm.repository';

const validStops = [
  {
    station: { id: 'origin' },
    arrivalTime: null,
    departureTime: '09:00',
    stopOrder: 1,
  },
  {
    station: { id: 'destination' },
    arrivalTime: '10:00',
    departureTime: null,
    stopOrder: 2,
  },
] as unknown as TimeTableStopOrmEntity[];

const validCoaches = [
  {
    coachNumber: 1,
    coachClass: { id: 'class' },
    coachLayout: {
      id: 'layout',
      seats: [
        {
          seatNumber: '1',
          rowNumber: 1,
          position: 1,
          side: 'LEFT',
          adjacencyGroup: 'R1-LEFT',
        },
      ],
    },
  },
] as unknown as CoachOrmEntity[];

const validFares = [
  {
    coachClass: { id: 'class' },
    originStation: { id: 'origin' },
    destinationStation: { id: 'destination' },
    priceInPiasters: 100,
  },
] as unknown as Fare[];

const incompleteInputs = [
  {
    reason: 'stops are incomplete',
    stops: [],
    coaches: validCoaches,
    fares: validFares,
  },
  {
    reason: 'the train has no coaches',
    stops: validStops,
    coaches: [],
    fares: validFares,
  },
  {
    reason: 'the fare matrix is incomplete',
    stops: validStops,
    coaches: validCoaches,
    fares: [],
  },
];

describe('TypeOrmTimetableRepository.publish', () => {
  it.each(incompleteInputs)(
    'does not publish when $reason',
    async ({ stops, coaches, fares }) => {
      const timetable = {
        id: 'timetable-id',
        status: true,
        train: { id: 'train-id' },
        version: 0,
        workingDays: ['monday'],
        effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
        effectiveTo: new Date('2026-01-31T00:00:00.000Z'),
      } as unknown as TimetableOrmEntity;
      const manager = {
        findOne: jest.fn().mockResolvedValue(timetable),
        find: jest
          .fn()
          .mockResolvedValueOnce(stops)
          .mockResolvedValueOnce(coaches)
          .mockResolvedValueOnce(fares),
        update: jest.fn(),
        getRepository: jest.fn(),
      };
      const dataSource = {
        transaction: jest.fn(
          (work: (manager: EntityManager) => Promise<unknown>) =>
            work(manager as unknown as EntityManager),
        ),
      } as unknown as DataSource;
      const repository = new TypeOrmTimetableRepository(
        {} as Repository<TimetableOrmEntity>,
        dataSource,
        { encryptPayload: jest.fn() } as unknown as OutboxEncryptionService,
      );

      await expect(repository.publish(timetable.id)).rejects.toThrow(
        BadRequestException,
      );
      expect(manager.update).not.toHaveBeenCalled();
      expect(manager.getRepository).not.toHaveBeenCalled();
    },
  );
});
