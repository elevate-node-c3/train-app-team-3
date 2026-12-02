import { Repository } from "typeorm";
import { StationOrmEntity } from "../entities/stations.typeorm.entity";
import { TypeOrmStationRepository } from "./stations.typeorm.repository";

describe("TypeOrmStationRepository search", () => {
  it("normalizes stored English and Arabic names before matching", async () => {
    const queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };
    const repository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    };
    const stationRepository = new TypeOrmStationRepository(
      repository as unknown as Repository<StationOrmEntity>,
    );

    await stationRepository.findByName("ا");

    expect(queryBuilder.where).toHaveBeenCalledWith(
      "station.isActive = :isActive",
      { isActive: true },
    );
    const [where, parameters] = queryBuilder.andWhere.mock.calls[0];
    expect(where).toContain(
      "LOWER(translate(station.name_en, 'أإآٱةىًٌٍَُِّْٰـ', 'ااااهي'))",
    );
    expect(where).toContain(
      "LOWER(translate(station.name_ar, 'أإآٱةىًٌٍَُِّْٰـ', 'ااااهي'))",
    );
    expect(where).toContain(
      "LOWER(translate(station.alternativeNames, 'أإآٱةىًٌٍَُِّْٰـ', 'ااااهي'))",
    );
    expect(where.match(/ILIKE :searchTerm/g)).toHaveLength(3);
    expect(parameters).toEqual({ searchTerm: "%ا%" });
  });
});
