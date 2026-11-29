import { Metadata } from "@grpc/grpc-js";
import { City } from "./domain/entities/city.entity";
import { CitiesController } from "./cities.controller";
import { CitiesService } from "./cities.service";

describe("CitiesController", () => {
  it("serializes create and update timestamps consistently", async () => {
    const city = {
      id: "city-id",
      name_ar: "مدينة",
      name_en: "City",
      governorateId: "governorate-id",
      governorate: {
        name_ar: "محافظة",
        name_en: "Governorate",
      },
      createdAt: new Date("2026-03-10T12:30:00.000Z"),
      updatedAt: new Date("2026-03-11T12:30:00.000Z"),
    } as unknown as City;
    const citiesService = {
      create: jest.fn().mockResolvedValue(city),
      update: jest.fn().mockResolvedValue(city),
    };
    const controller = new CitiesController(
      citiesService as unknown as CitiesService,
    );
    const metadata = new Metadata();

    const created = await controller.createCity(
      {
        nameAr: "مدينة",
        nameEn: "City",
        governorateId: "governorate-id",
      },
      metadata,
    );
    const updated = await controller.updateCity(
      { id: "city-id", nameEn: "Updated city" },
      metadata,
    );

    expect(created.createdAt).toBe("2026-03-10T12:30:00.000Z");
    expect(created.updatedAt).toBe("2026-03-11T12:30:00.000Z");
    expect(updated.createdAt).toBe("2026-03-10T12:30:00.000Z");
    expect(updated.updatedAt).toBe("2026-03-11T12:30:00.000Z");
  });
});
