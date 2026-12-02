import { status } from "@grpc/grpc-js";
import { RpcException } from "@nestjs/microservices";
import { CatalogLanguage } from "../../grpc/grpc-language";
import { normalizeArabicSearchText } from "../../grpc/arabic-search-normalization";

function isAllowedSearchLetter(character: string): boolean {
  return (
    /^[a-z]$/i.test(character) ||
    (/^\p{Script=Arabic}$/u.test(character) && /^\p{L}$/u.test(character))
  );
}

export function normalizeSearchTerm(
  value: string,
  language: CatalogLanguage = "ar",
): string {
  const trimmed = normalizeArabicSearchText(value).trim();
  if (trimmed.split(/\s+/).filter(Boolean).length > 1) {
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message:
        language === "ar"
          ? "يجب أن تتكون عبارة البحث من كلمة واحدة."
          : "Search term must contain a single word.",
    });
  }

  const normalized = Array.from(trimmed)
    .filter(isAllowedSearchLetter)
    .join("")
    .toLowerCase();

  if (!normalized) {
    throw new RpcException({
      code: status.INVALID_ARGUMENT,
      message:
        language === "ar"
          ? "يجب أن تحتوي عبارة البحث على أحرف عربية أو إنجليزية."
          : "Search term must include Arabic or English letters.",
    });
  }

  return normalized;
}
