import {
  normalizeArabicSearchSql,
  normalizeArabicSearchText,
} from "./arabic-search-normalization";

describe("Arabic search normalization", () => {
  it("normalizes Arabic variants and removes diacritics", () => {
    expect(normalizeArabicSearchText("أَإِآٱ هَة")).toBe("اااا هه");
    expect(normalizeArabicSearchText("على")).toBe("علي");
  });

  it("builds a database expression that normalizes stored Arabic text too", () => {
    expect(normalizeArabicSearchSql("station.name_ar")).toBe(
      "LOWER(translate(station.name_ar, 'أإآٱةىًٌٍَُِّْٰـ', 'ااااهي'))",
    );
  });
});
