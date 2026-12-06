import {
  TRIP_PUBLISHED_EVENT_KEY,
  TRIP_WITHDRAWN_EVENT_KEY,
  type TripPublishedEvent,
  type TripWithdrawnEvent,
} from '@app/contracts';

export {
  type TripPublishedEvent,
  type TripWithdrawnEvent,
} from '@app/contracts';

export const CATALOG_ROUTING_KEYS = {
  TRIP_PUBLISHED: TRIP_PUBLISHED_EVENT_KEY,
  TRIP_WITHDRAWN: TRIP_WITHDRAWN_EVENT_KEY,
  TIMETABLE_PUBLISHED: 'timetable-published',
} as const;

export interface TimetablePublishedEvent {
  version: 1;
  eventId: string;
  correlationId: string;
  eventType: 'timetable-published';
  occurredAt: string;
  timetableId: string;
  trainId: string;
  timetableVersion: number;
  effectiveFrom: string;
  effectiveTo: string;
}