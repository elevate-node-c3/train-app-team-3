import { Metadata } from "@grpc/grpc-js";
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { Observable, finalize, tap } from "rxjs";
import { CorrelationContext } from "./correlation-context";

const CORRELATION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class CorrelationRpcInterceptor implements NestInterceptor {
  constructor(private readonly serviceName: string) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const metadata = context.getArgs()[1];
    const metadataValue =
      metadata instanceof Metadata
        ? metadata.get("x-correlation-id")[0]
        : undefined;
    const incomingId = Buffer.isBuffer(metadataValue)
      ? metadataValue.toString("utf8")
      : metadataValue;
    const correlationId =
      typeof incomingId === "string" &&
      CORRELATION_ID_PATTERN.test(incomingId)
        ? incomingId
        : randomUUID();
    const rpc = `${context.getClass().name}.${context.getHandler().name}`;
    const startedAt = Date.now();
    let outcome: "success" | "error" | "cancelled" = "cancelled";

    return new Observable((subscriber) =>
      CorrelationContext.runWithCorrelationId(
        correlationId,
        () => {
          this.write("rpc.request.started", correlationId, rpc);
          return next
            .handle()
            .pipe(
              tap({
                error: () => (outcome = "error"),
                complete: () => (outcome = "success"),
              }),
              finalize(() =>
                this.write("rpc.request.completed", correlationId, rpc, {
                  outcome,
                  durationMs: Date.now() - startedAt,
                }),
              ),
            )
            .subscribe(subscriber);
        },
      ),
    );
  }

  private write(
    event: string,
    correlationId: string,
    rpc: string,
    fields: Record<string, string | number> = {},
  ): void {
    process.stdout.write(
      `${JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "info",
        service: this.serviceName,
        correlationId,
        context: rpc,
        event,
        ...fields,
      })}\n`,
    );
  }
}
