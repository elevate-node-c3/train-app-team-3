import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import configuration from "./config/config";
import { configValidationSchema } from "./config/config.schema";
import { AuthModule } from "./modules/auth/auth.module";
import { RateLimitModule } from "./common/rate.limit/rate.limit.module";
import { GatewayI18nModule } from "./i18n/i18n.module";
import { PassengersModule } from "./modules/passengers/passengers.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { GatewayObservabilityModule } from "./common/observability/gateway-observability.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: "apps/gateway/.env",
      load: [configuration],
      validationSchema: configValidationSchema,
    }),
    GatewayObservabilityModule,
    GatewayI18nModule,
    AuthModule,
    PassengersModule,
    RateLimitModule,
    CatalogModule,
  ],
})
export class GatewayModule {}
