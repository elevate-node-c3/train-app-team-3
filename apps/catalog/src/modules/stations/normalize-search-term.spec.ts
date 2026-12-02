import { RpcException } from "@nestjs/microservices";
import { normalizeSearchTerm } from "./normalize-search-term";

describe("normalizeSearchTerm", () => {
  it("keeps English letters, lowercases them, and removes other characters", () => {
    expect(normalizeSearchTerm("  North-123! ")).toBe("north");
  });

  it("normalizes Arabic letters and removes diacritics and punctuation", () => {
    expect(normalizeSearchTerm("مَحَطَّة!")).toBe("محطه");
  });

  it("maps Arabic letter variants to the same canonical characters", () => {
    expect(normalizeSearchTerm("أإآٱ")).toBe("اااا");
    expect(normalizeSearchTerm("ة")).toBe(normalizeSearchTerm("ه"));
    expect(normalizeSearchTerm("ى")).toBe(normalizeSearchTerm("ي"));
  });

  it("rejects searches containing more than one word", () => {
    try {
      normalizeSearchTerm("north station", "en");
      throw new Error("Expected multi-word search to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(RpcException);
      expect((error as RpcException).getError()).toMatchObject({
        code: 3,
        message: "Search term must contain a single word.",
      });
    }
  });

  it("rejects values with no remaining Arabic or English letters", () => {
    try {
      normalizeSearchTerm("123!?", "en");
      throw new Error("Expected empty normalized search to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(RpcException);
      expect((error as RpcException).getError()).toMatchObject({
        code: 3,
        message: "Search term must include Arabic or English letters.",
      });
    }
  });

  it("localizes invalid search messages using the request language", () => {
    try {
      normalizeSearchTerm("محطة قطار", "ar");
      throw new Error("Expected multi-word search to throw");
    } catch (error) {
      expect((error as RpcException).getError()).toMatchObject({
        message: "يجب أن تتكون عبارة البحث من كلمة واحدة.",
      });
    }
  });
});
