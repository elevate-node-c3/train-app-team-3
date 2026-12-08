import { registerAs } from '@nestjs/config';

export default registerAs('inventory', () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.INVENTORY_PORT) || 50053,
  database: {
    host: process.env.INVENTORY_DB_HOST ?? 'localhost',
    port: Number(process.env.INVENTORY_DB_PORT) || 5432,
    username: process.env.INVENTORY_DB_USER ?? 'postgres',
    password: process.env.INVENTORY_DB_PASS ?? 'postgres',
    name: process.env.INVENTORY_DB_NAME ?? 'inventory_db',
  },
}));
