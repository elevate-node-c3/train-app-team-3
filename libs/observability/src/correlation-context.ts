import { AsyncLocalStorage } from "async_hooks";
import { Injectable } from "@nestjs/common";

@Injectable()
export class CorrelationContext {
  private static readonly storage = new AsyncLocalStorage<string>();

  run<T>(correlationId: string, callback: () => T): T {
    return CorrelationContext.runWithCorrelationId(correlationId, callback);
  }

  getCorrelationId(): string | undefined {
    return CorrelationContext.getCurrentCorrelationId();
  }

  static runWithCorrelationId<T>(correlationId: string, callback: () => T): T {
    return CorrelationContext.storage.run(correlationId, callback);
  }

  static getCurrentCorrelationId(): string | undefined {
    return CorrelationContext.storage.getStore();
  }
}
