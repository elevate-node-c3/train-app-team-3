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
  const normalized = Array.from(
    normalizeArabicSearchText(value).trim().replace(/\s+/g, " "),
  )
    .filter(
      (character) =>
        character === " " ||
        character === "%" ||
        character === "_" ||
        character === "\\" ||
        isAllowedSearchLetter(character),
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^ال(?=\p{Script=Arabic})/u, "");

  if (!Array.from(normalized).some(isAllowedSearchLetter)) {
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
