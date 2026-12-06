import { MigrationInterface } from 'typeorm';
import { CreateCitiesTable1795000000000 } from './1795000000000-CreateCitiesTable';
import { CreateOutboxEventsTable1796500000000 } from './1796500000000-CreateOutboxEventsTable';
import { CreateTripAvailabilitySnapshots1796500000001 } from './1796500000001-CreateTripAvailabilitySnapshots';

export const migrations: Array<new () => MigrationInterface> = [
  CreateCitiesTable1795000000000,
  CreateOutboxEventsTable1796500000000,
  CreateTripAvailabilitySnapshots1796500000001,
];