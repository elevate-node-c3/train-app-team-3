import { Metadata } from "@grpc/grpc-js";
import { Governorate } from "./domain/entities/governorate.entity";
import { GovernoratesController } from "./governorates.controller";
import { GovernoratesService } from "./governorates.service";

describe("GovernoratesController", () => {
  it("serializes create and update timestamps consistently", async () => {
    const governorate = {
      id: "governorate-id",
      name_ar: "محافظة",
      name_en: "Governorate",
      createdAt: new Date("2026-03-10T12:30:00.000Z"),
      updatedAt: new Date("2026-03-11T12:30:00.000Z"),
    } as Governorate;
    const governoratesService = {
      create: jest.fn().mockResolvedValue(governorate),
      update: jest.fn().mockResolvedValue(governorate),
    };
    const controller = new GovernoratesController(
      governoratesService as unknown as GovernoratesService,
    );
    const metadata = new Metadata();

    const created = await controller.createGovernorate(
      { nameAr: "محافظة", nameEn: "Governorate" },
      metadata,
    );
    const updated = await controller.updateGovernorate(
      { id: "governorate-id", nameEn: "Updated" },
      metadata,
    );

    expect(created.createdAt).toBe("2026-03-10T12:30:00.000Z");
    expect(created.updatedAt).toBe("2026-03-11T12:30:00.000Z");
    expect(updated.createdAt).toBe("2026-03-10T12:30:00.000Z");
    expect(updated.updatedAt).toBe("2026-03-11T12:30:00.000Z");
  });
});
