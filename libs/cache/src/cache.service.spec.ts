import { Logger } from "@nestjs/common";
import Redis from "ioredis";
import { CacheService } from "./cache.service";

describe("CacheService", () => {
  const redis = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    incr: jest.fn(),
    ttl: jest.fn(),
    disconnect: jest.fn(),
  };
  let service: CacheService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CacheService(redis as unknown as Redis);
  });

  it("uses a jittered TTL for every cache write", async () => {
    const random = jest.spyOn(Math, "random").mockReturnValue(0);
    redis.set.mockResolvedValue("OK");

    await expect(service.set("key", "value", 10)).resolves.toBe("OK");
    expect(redis.set).toHaveBeenCalledWith("key", "value", "EX", 9);

    random.mockRestore();
  });

  it("rejects cache writes without a positive finite TTL", async () => {
    await expect(service.set("key", "value", 0)).rejects.toThrow(RangeError);
    await expect(
      service.set("key", "value", Number.POSITIVE_INFINITY),
    ).rejects.toThrow(RangeError);
    expect(redis.set).not.toHaveBeenCalled();
  });

  it("fails open and logs Redis degradation only once", async () => {
    const warn = jest
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => undefined);
    redis.get.mockRejectedValue(new Error("Redis unavailable"));
    redis.set.mockRejectedValue(new Error("Redis unavailable"));

    await expect(service.get("key")).resolves.toBeNull();
    await expect(service.set("key", "value", 10)).resolves.toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);

    warn.mockRestore();
  });

  it("logs a later outage again after Redis recovers", async () => {
    const warn = jest
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => undefined);
    redis.get
      .mockRejectedValueOnce(new Error("Redis unavailable"))
      .mockResolvedValueOnce("value")
      .mockRejectedValueOnce(new Error("Redis unavailable"));

    await expect(service.get("key")).resolves.toBeNull();
    await expect(service.get("key")).resolves.toBe("value");
    await expect(service.get("key")).resolves.toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);

    warn.mockRestore();
  });

  it("distinguishes an unset epoch from a Redis failure", async () => {
    redis.get.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("offline"));

    await expect(service.getEpoch("station:search")).resolves.toBe(0);
    await expect(service.getEpoch("station:search")).resolves.toBeNull();
  });
});
