import { Global, MiddlewareConsumer, Module, NestModule, RequestMethod } from "@nestjs/common";
import { CorrelationContext } from "./correlation-context";
import { CorrelationIdMiddleware } from "./correlation-id.middleware";
import { GatewayLogger } from "./gateway-logger.service";

@Global()
@Module({
  providers: [CorrelationContext, CorrelationIdMiddleware, GatewayLogger],
  exports: [CorrelationContext, GatewayLogger],
})
export class GatewayObservabilityModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(CorrelationIdMiddleware)
      .forRoutes({ path: "*", method: RequestMethod.ALL });
  }
}
