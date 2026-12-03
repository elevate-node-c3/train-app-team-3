const ARABIC_VARIANT_PATTERN = /[أإآٱةى]/gu;
const ARABIC_DIACRITICS_AND_TATWEEL = /[\u064B-\u065F\u0670\u0640]/gu;
type ArabicSearchColumn =
  | "station.name_en"
  | "station.name_ar"
  | "station.alternativeNames"
  | "city.name_en"
  | "city.name_ar"
  | "governorate.name_en"
  | "governorate.name_ar";

export function normalizeArabicSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(ARABIC_DIACRITICS_AND_TATWEEL, "")
    .replace(ARABIC_VARIANT_PATTERN, (character) => {
      if (character === "ة") return "ه";
      if (character === "ى") return "ي";
      return "ا";
    })
    .toLowerCase();
}

export function normalizeArabicSearchSql(column: ArabicSearchColumn): string {
  return `LOWER(translate(${column}, 'أإآٱةىًٌٍَُِّْٰـ', 'ااااهي'))`;
}
