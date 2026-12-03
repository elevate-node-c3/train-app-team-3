import { RpcException } from "@nestjs/microservices";
import { normalizeSearchTerm } from "./normalize-search-term";

describe("normalizeSearchTerm", () => {
  it("keeps English letters, lowercases them, and removes other characters", () => {
    expect(normalizeSearchTerm("  North-123! ")).toBe("north");
  });

  it("preserves multi-word names while collapsing repeated whitespace", () => {
    expect(normalizeSearchTerm("  Sidi   Gaber  ", "en")).toBe("sidi gaber");
    expect(normalizeSearchTerm("Kafr El Zayat", "en")).toBe("kafr el zayat");
    expect(normalizeSearchTerm("Beni Suef", "en")).toBe("beni suef");
    expect(normalizeSearchTerm("سيدي   جابر", "ar")).toBe("سيدي جابر");
  });

  it("normalizes a leading Arabic definite article and preserves LIKE characters", () => {
    expect(normalizeSearchTerm("المنصورة", "ar")).toBe("منصوره");
    expect(normalizeSearchTerm("  Sidi %_\\ Gaber ", "en")).toBe(
      "sidi %_\\ gaber",
    );
  });

  it("normalizes Arabic letters and removes diacritics and punctuation", () => {
    expect(normalizeSearchTerm("مَحَطَّة!")).toBe("محطه");
  });

  it("maps Arabic letter variants to the same canonical characters", () => {
    expect(normalizeSearchTerm("أإآٱ")).toBe("اااا");
    expect(normalizeSearchTerm("ة")).toBe(normalizeSearchTerm("ه"));
    expect(normalizeSearchTerm("ى")).toBe(normalizeSearchTerm("ي"));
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

});
