import { Metadata } from "@grpc/grpc-js";
import { I18nContext } from "nestjs-i18n";
import { CorrelationContext } from "./correlation-context";
import { withCorrelationMetadata } from "./correlation-metadata";

describe("withCorrelationMetadata", () => {
  it("adds the current correlation ID to outgoing gRPC metadata", () => {
    const correlationContext = new CorrelationContext();
    const rpc = jest.fn();
    const service = withCorrelationMetadata({ search: rpc });
    const correlationId = "9c548255-4cb0-4145-b81a-63cf0db984ed";

    correlationContext.run(correlationId, () => {
      service.search({ query: "trains" });
    });

    const metadata = rpc.mock.calls[0][1] as Metadata;
    expect(metadata.get("x-correlation-id")).toEqual([correlationId]);
  });

  it("preserves existing metadata when adding the correlation ID", () => {
    const correlationContext = new CorrelationContext();
    const rpc = jest.fn();
    const service = withCorrelationMetadata({ search: rpc });
    const metadata = new Metadata();
    metadata.set("accept-language", "ar");

    correlationContext.run("correlation-id", () => {
      service.search({ query: "trains" }, metadata);
    });

    expect(metadata.get("accept-language")).toEqual(["ar"]);
    expect(metadata.get("x-correlation-id")).toEqual(["correlation-id"]);
  });

  it("adds the resolved request language to outgoing gRPC metadata", () => {
    const correlationContext = new CorrelationContext();
    const rpc = jest.fn();
    const service = withCorrelationMetadata({ search: rpc });
    const currentI18nContext = jest
      .spyOn(I18nContext, "current")
      .mockReturnValue({ lang: "ar" } as I18nContext);

    correlationContext.run("correlation-id", () => {
      service.search({ query: "trains" });
    });

    const metadata = rpc.mock.calls[0][1] as Metadata;
    expect(metadata.get("accept-language")).toEqual(["ar"]);
    expect(metadata.get("x-correlation-id")).toEqual(["correlation-id"]);
    currentI18nContext.mockRestore();
  });

  it("preserves explicitly supplied language metadata", () => {
    const rpc = jest.fn();
    const service = withCorrelationMetadata({ search: rpc });
    const metadata = new Metadata();
    metadata.set("accept-language", "en");
    const currentI18nContext = jest
      .spyOn(I18nContext, "current")
      .mockReturnValue({ lang: "ar" } as I18nContext);

    service.search({ query: "trains" }, metadata);

    expect(metadata.get("accept-language")).toEqual(["en"]);
    currentI18nContext.mockRestore();
  });
});
