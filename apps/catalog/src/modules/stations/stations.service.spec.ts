import { CacheService } from "../../../../../libs/cache/src";
import { CitiesService } from "../cities/cities.service";
import { StationRepository } from "./domain/repositories/station.repository";
import { StationsService } from "./stations.service";

describe("StationsService search", () => {
  const repository = {
    findByName: jest.fn(),
  };
  const cache = {
    get: jest.fn(),
    set: jest.fn(),
    getEpoch: jest.fn(),
  };
  let service: StationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    cache.get.mockResolvedValue(null);
    cache.getEpoch.mockResolvedValue(0);
    repository.findByName.mockResolvedValue([]);
    service = new StationsService(
      repository as unknown as StationRepository,
      cache as unknown as CacheService,
      {} as CitiesService,
    );
  });

  it("normalizes the search word before using it for cache and repository lookup", async () => {
    await service.findByName("  North-123! ");

    expect(repository.findByName).toHaveBeenCalledWith("north");
    expect(cache.set).toHaveBeenCalledWith(
      "station:search:0:north",
      "[]",
      300,
    );
  });

  it("bypasses cache when the namespace epoch cannot be read", async () => {
    cache.getEpoch.mockResolvedValue(null);

    await service.findByName("north");

    expect(repository.findByName).toHaveBeenCalledWith("north");
    expect(cache.get).not.toHaveBeenCalled();
    expect(cache.set).not.toHaveBeenCalled();
  });

  it("rejects multiple words before searching", async () => {
    await expect(service.findByName("north station")).rejects.toMatchObject({
      error: {
        message: "Search term must contain a single word.",
      },
    });

    expect(repository.findByName).not.toHaveBeenCalled();
  });
});
