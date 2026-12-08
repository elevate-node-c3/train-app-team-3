import Joi from 'joi';

export const configValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  INVENTORY_PORT: Joi.number().port().default(50053),
  INVENTORY_DB_HOST: Joi.string().default('localhost'),
  INVENTORY_DB_PORT: Joi.number().port().default(5432),
  INVENTORY_DB_USER: Joi.string().default('postgres'),
  INVENTORY_DB_PASS: Joi.string().default('postgres'),
  INVENTORY_DB_NAME: Joi.string().default('inventory_db'),
  OUTBOX_ENCRYPTION_KEY: Joi.string()
    .pattern(/^[a-f0-9]{64}$/i)
    .required(),
});
