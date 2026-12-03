import { Metadata } from "@grpc/grpc-js";
import { Station } from "./domain/entities/station.entity";
import { StationsController } from "./stations.controller";
import { StationsService } from "./stations.service";

describe("StationsController", () => {
  it("uses the incoming language for station and governorate names", async () => {
    const station = {
      id: "station-id",
      name_ar: "محطة",
      name_en: "Station",
      address: "Address",
      isActive: true,
      cityId: "city-id",
      alternativeNames: [],
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      city: { governorateId: "governorate-id" },
    } as unknown as Station;
    const stationsService = {
      getAllStation: jest.fn().mockResolvedValue([
        {
          id: "governorate-id",
          name_ar: "محافظة",
          name_en: "Governorate",
          stations: [station],
        },
      ]),
    };
    const controller = new StationsController(
      stationsService as unknown as StationsService,
    );
    const metadata = new Metadata();
    metadata.set("accept-language", "ar-EG");

    const response = await controller.getStations({}, metadata);

    expect(response.governorates?.[0]?.name).toBe("محافظة");
    expect(response.governorates?.[0]?.stations?.[0]?.name).toBe("محطة");
  });

  it("maps station search records through the localized response shape", async () => {
    const station = {
      id: "station-id",
      name_ar: "محطة",
      name_en: "Station",
      address: "Address",
      isActive: true,
      cityId: "city-id",
      alternativeNames: ["Alt"],
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
      city: { governorateId: "governorate-id" },
    } as unknown as Station;
    const stationsService = {
      findByName: jest.fn().mockResolvedValue([station]),
    };
    const controller = new StationsController(
      stationsService as unknown as StationsService,
    );
    const metadata = new Metadata();
    metadata.set("accept-language", "ar-EG");

    const response = await controller.searchStations({ q: "station" }, metadata);

    expect(response.stations?.[0]).toMatchObject({
      id: "station-id",
      name: "محطة",
      nameEn: "Station",
      nameAr: "محطة",
      cityId: "city-id",
      governorateId: "governorate-id",
      alternativeNames: ["Alt"],
    });
    expect(stationsService.findByName).toHaveBeenCalledWith("station", "ar");
  });
});
