export const EVENTS_EXCHANGE = 'app.events';
export const DEAD_LETTER_EXCHANGE = 'app.events.dead-letter';

export const EVENT_QUEUES = [
  {
    queue: 'inventory.trip-events',
    routingKeys: ['trip-published', 'trip-withdrawn'],
    deadLetterQueue: 'inventory.trip-events.dead-letter',
  },
  {
    queue: 'catalog.timetable-published',
    routingKeys: ['timetable-published'],
    deadLetterQueue: 'catalog.timetable-published.dead-letter',
  },
  {
    queue: 'catalog.inventory-events',
    routingKeys: ['trip-seats-created', 'trip-publication-refused'],
    deadLetterQueue: 'catalog.inventory-events.dead-letter',
  },
];