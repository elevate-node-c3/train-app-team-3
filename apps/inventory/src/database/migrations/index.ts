import { MigrationInterface } from 'typeorm';
import { CreateInventoryTables1796500000000 } from './1796500000000-CreateInventoryTables';
import { CreateInventoryOutboxTable1796500000001 } from './1796500000001-CreateInventoryOutboxTable';

export const migrations: Array<new () => MigrationInterface> = [
  CreateInventoryTables1796500000000,
  CreateInventoryOutboxTable1796500000001,
];
