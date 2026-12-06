import type { TripPublishedEvent } from '@app/contracts';
import {
  decideTripPublication,
  ExistingTripSnapshot,
} from './trip-publication.policy';

const publication = (version: number): TripPublishedEvent =>
  ({
    eventType: 'trip-published',
    eventId: `event-${version}`,
    tripId: 'trip-1',
    timetableVersion: version,
    stops: [
      { stationId: 'station-1', position: 1 },
      { stationId: 'station-2', position: 2 },
    ],
    coaches: [
      {
        coachId: 'coach-1',
        class: { id: 'class-1', nameAr: 'Class', nameEn: 'Class' },
        seats: [{ seatNumber: '1', rowNumber: 1, position: 1, side: 'LEFT', adjacencyGroup: 'A' }],
      },
    ],
  }) as TripPublishedEvent;

const currentTrip = (overrides: Partial<ExistingTripSnapshot> = {}): ExistingTripSnapshot => ({
  status: 'PUBLISHED',
  publicationVersion: 1,
  stops: [
    { stationId: 'station-1', position: 1 },
    { stationId: 'station-2', position: 2 },
  ],
  coaches: [
    {
      coachId: 'coach-1',
      classId: 'class-1',
      seats: [
        {
          seatId: 'seat-1',
          seatNumber: '1',
          rowNumber: 1,
          position: 1,
          side: 'LEFT',
          adjacencyGroup: 'A',
          occupied: false,
        },
      ],
    },
  ],
  ...overrides,
});

describe('decideTripPublication', () => {
  it('ignores stale versions and refuses to reopen a closed trip', () => {
    expect(decideTripPublication(currentTrip(), publication(1))).toEqual({
      kind: 'ignore',
    });
    expect(
      decideTripPublication(
        currentTrip({ status: 'CLOSED', publicationVersion: 1 }),
        publication(2),
      ),
    ).toEqual({ kind: 'ignore' });
  });

  it('allows an additive coach while retaining existing occupied seats', () => {
    const event = publication(2);
    event.coaches.push({
      coachId: 'coach-2',
      coachNumber: 2,
      class: { id: 'class-1', nameAr: 'Class', nameEn: 'Class' },
      layoutId: 'layout-2',
      seats: [],
    });
    const current = currentTrip();
    current.coaches[0].seats[0].occupied = true;

    expect(decideTripPublication(current, event)).toEqual({ kind: 'apply' });
  });

  it('refuses to remove an occupied seat', () => {
    const current = currentTrip();
    current.coaches[0].seats[0].occupied = true;
    const event = publication(2);
    event.coaches[0].seats = [];

    expect(decideTripPublication(current, event)).toEqual({
      kind: 'refuse',
      code: 'OCCUPIED_SEAT_REMOVED',
    });
  });
});
