import { Injectable } from "@nestjs/common";
import { CorrelationContext } from "./correlation-context";

type LogFields = Record<string, boolean | number | string | undefined>;

@Injectable()
export class GatewayLogger {
  constructor(private readonly correlationContext: CorrelationContext) {}

  info(event: string, context: string, fields: LogFields = {}): void {
    this.write("info", event, context, fields);
  }

  warn(event: string, context: string, fields: LogFields = {}): void {
    this.write("warn", event, context, fields);
  }

  error(event: string, context: string, fields: LogFields = {}): void {
    this.write("error", event, context, fields);
  }

  private write(
    level: "info" | "warn" | "error",
    event: string,
    context: string,
    fields: LogFields,
  ): void {
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      service: "gateway",
      correlationId:
        this.correlationContext.getCorrelationId() ?? "not-available",
      context,
      event,
      ...fields,
    });

    process.stdout.write(`${entry}\n`);
  }
}
