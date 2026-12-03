import { ConfigService } from "@nestjs/config";
import { createCatalogGrpcOptions } from "./catalog-client.module";

describe("CatalogClientModule options", () => {
  it("sets a gRPC service-config deadline for Catalog RPCs", () => {
    const config = {
      get: jest.fn().mockReturnValue("catalog:50052"),
    } as unknown as ConfigService;
    const options = createCatalogGrpcOptions(config);
    const rawServiceConfig =
      options.options.channelOptions?.["grpc.service_config"];
    if (typeof rawServiceConfig !== "string") {
      throw new Error("Catalog gRPC service config is missing.");
    }
    const serviceConfig = JSON.parse(
      rawServiceConfig,
    );

    expect(serviceConfig).toEqual({
      methodConfig: [
        {
          name: [{ service: "catalog.CatalogService" }],
          timeout: "5s",
        },
      ],
    });
  });
});
