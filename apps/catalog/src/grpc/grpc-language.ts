import { Metadata } from "@grpc/grpc-js";

export type CatalogLanguage = "ar" | "en";

export function getCatalogLanguage(
  metadata?: Metadata,
): CatalogLanguage | undefined {
  const metadataValue =
    metadata?.get("accept-language")[0] ?? metadata?.get("lang")[0];
  const language = Buffer.isBuffer(metadataValue)
    ? metadataValue.toString("utf8")
    : metadataValue;
  const primaryLanguage = language
    ?.split(",")[0]
    ?.split(";")[0]
    ?.trim()
    .toLowerCase()
    .split("-")[0];

  return primaryLanguage === "en" || primaryLanguage === "ar"
    ? primaryLanguage
    : undefined;
}
