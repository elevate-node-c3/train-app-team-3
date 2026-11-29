import { Metadata } from "@grpc/grpc-js";
import { SearchTripsRequest } from "@app/contracts/generated/catalog/messages.grpc.interfaces";
import { TripSearchService } from "./trip-search.service";
import { TripSearchController } from "./trip-search.controller";

describe("TripSearchController", () => {
  it("uses the language from gRPC metadata over the request payload", async () => {
    const tripSearchService = {
      search: jest.fn().mockResolvedValue({ trips: [] }),
    };
    const controller = new TripSearchController(
      tripSearchService as unknown as TripSearchService,
    );
    const metadata = new Metadata();
    metadata.set("accept-language", "ar-EG");
    const request = { language: "en" } as SearchTripsRequest;

    await controller.searchTrips(request, metadata);

    expect(tripSearchService.search).toHaveBeenCalledWith({
      language: "ar",
    });
  });

  it("keeps the request language when metadata does not provide one", async () => {
    const tripSearchService = {
      search: jest.fn().mockResolvedValue({ trips: [] }),
    };
    const controller = new TripSearchController(
      tripSearchService as unknown as TripSearchService,
    );
    const request = { language: "en" } as SearchTripsRequest;

    await controller.searchTrips(request, new Metadata());

    expect(tripSearchService.search).toHaveBeenCalledWith(request);
  });
});
