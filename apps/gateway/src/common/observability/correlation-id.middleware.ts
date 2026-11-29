import { randomUUID } from "crypto";
import { Injectable, NestMiddleware } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { CorrelationContext } from "./correlation-context";
import { GatewayLogger } from "./gateway-logger.service";

interface CorrelatedRequest extends Request {
  correlationId: string;
}

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  constructor(
    private readonly correlationContext: CorrelationContext,
    private readonly logger: GatewayLogger,
  ) {}

  use(request: Request, response: Response, next: NextFunction): void {
    const correlationId = randomUUID();
    const correlatedRequest = request as CorrelatedRequest;
    const startedAt = Date.now();

    correlatedRequest.correlationId = correlationId;
    response.setHeader("x-correlation-id", correlationId);

    this.correlationContext.run(correlationId, () => {
      this.logger.info("http.request.started", "HttpRequest", {
        method: request.method,
        path: request.path,
      });

      response.once("finish", () => {
        this.logger.info("http.request.completed", "HttpRequest", {
          method: request.method,
          path: request.path,
          statusCode: response.statusCode,
          durationMs: Date.now() - startedAt,
        });
      });

      next();
    });
  }
}
