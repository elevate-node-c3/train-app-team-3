import { Metadata } from "@grpc/grpc-js";
import { I18nContext } from "nestjs-i18n";
import { CorrelationContext } from "./correlation-context";

export function withCorrelationMetadata<Service extends object>(
  service: Service,
): Service {
  return new Proxy(service, {
    get(target, property, receiver) {
      const method = Reflect.get(target, property, receiver);
      if (typeof method !== "function") return method;

      return (...args: unknown[]) => {
        const correlationId = CorrelationContext.getCurrentCorrelationId();
        const language = I18nContext.current()?.lang;
        if (!correlationId && !language) {
          return Reflect.apply(method, target, args);
        }

        const metadata =
          args[1] instanceof Metadata ? args[1] : new Metadata();
        if (language && metadata.get("accept-language").length === 0) {
          metadata.set("accept-language", language);
        }
        if (correlationId) {
          metadata.set("x-correlation-id", correlationId);
        }
        const forwardedArgs = [...args];
        forwardedArgs[1] = metadata;
        return Reflect.apply(method, target, forwardedArgs);
      };
    },
  });
}
