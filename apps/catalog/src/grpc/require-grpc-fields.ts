import { Metadata, status } from "@grpc/grpc-js";
import { RpcException } from "@nestjs/microservices";
import { getCatalogLanguage } from "./grpc-language";

export function requireGrpcFields<
  Message extends object,
  Key extends keyof Message,
>(
  message: Message,
  metadata: Metadata,
  ...keys: Key[]
): asserts message is Message & Required<Pick<Message, Key>> {
  const missing = keys.filter((key) => message[key] === undefined);
  if (missing.length > 0) {
    const language = getCatalogLanguage(metadata) ?? "en";
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message:
        language === "ar"
          ? `الحقول المطلوبة مفقودة: ${missing.join(", ")}`
          : `Missing required fields: ${missing.join(", ")}`,
    });
  }
}
