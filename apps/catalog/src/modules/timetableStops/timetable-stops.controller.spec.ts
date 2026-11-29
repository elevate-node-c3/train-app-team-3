import { Metadata } from "@grpc/grpc-js";
import { TimetableStop } from "./domain/entities/timetable-stop.entity";
import { TimetableStopsController } from "./timetable-stops.controller";
import { TimetableStopsService } from "./timetable-stops.service";

describe("TimetableStopsController", () => {
  it("includes serialized create and update timestamps in the response", async () => {
    const stop = {
      id: "stop-id",
      arrivalTime: "10:00",
      departureTime: "10:05",
      stopOrder: 1,
      timeTable: { id: "timetable-id" },
      station: { id: "station-id" },
      createdAt: new Date("2026-03-10T12:30:00.000Z"),
      updatedAt: new Date("2026-03-11T12:30:00.000Z"),
    } as TimetableStop;
    const timetableStopsService = {
      create: jest.fn().mockResolvedValue(stop),
      update: jest.fn().mockResolvedValue(stop),
      findOne: jest.fn().mockResolvedValue(stop),
    };
    const controller = new TimetableStopsController(
      timetableStopsService as unknown as TimetableStopsService,
    );
    const metadata = new Metadata();

    const created = await controller.createTimetableStop(
      { stopOrder: 1, timetableId: "timetable-id", stationId: "station-id" },
      metadata,
    );
    const updated = await controller.updateTimetableStop(
      { id: "stop-id", stopOrder: 2 },
      metadata,
    );

    expect(created.createdAt).toBe("2026-03-10T12:30:00.000Z");
    expect(created.updatedAt).toBe("2026-03-11T12:30:00.000Z");
    expect(updated.createdAt).toBe("2026-03-10T12:30:00.000Z");
    expect(updated.updatedAt).toBe("2026-03-11T12:30:00.000Z");
  });
});
