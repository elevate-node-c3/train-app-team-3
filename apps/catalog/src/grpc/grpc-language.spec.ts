import { Metadata } from "@grpc/grpc-js";
import { getCatalogLanguage } from "./grpc-language";

describe("getCatalogLanguage", () => {
  it("normalizes the language from accept-language metadata", () => {
    const metadata = new Metadata();
    metadata.set("accept-language", "ar-EG, en;q=0.8");

    expect(getCatalogLanguage(metadata)).toBe("ar");
  });

  it("supports the lang metadata alias", () => {
    const metadata = new Metadata();
    metadata.set("lang", "en-US");

    expect(getCatalogLanguage(metadata)).toBe("en");
  });

  it("returns undefined for missing or unsupported metadata", () => {
    expect(getCatalogLanguage()).toBeUndefined();

    const metadata = new Metadata();
    metadata.set("accept-language", "fr-FR");
    expect(getCatalogLanguage(metadata)).toBeUndefined();
  });
});
