import { Repository } from "typeorm";
import { GovernorateOrmEntity } from "../entities/governorates.typeorm.entity";
import { TypeOrmGovernorateRepository } from "./governorates.typeorm.repository";

describe("TypeOrmGovernorateRepository name matching", () => {
  it("normalizes stored Arabic and English names before matching", async () => {
    const queryBuilder = {
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    const repository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    };
    const governorateRepository = new TypeOrmGovernorateRepository(
      repository as unknown as Repository<GovernorateOrmEntity>,
    );

    await governorateRepository.findByName("اه");

    const [where, parameters] = queryBuilder.where.mock.calls[0];
    expect(where).toContain(
      "LOWER(translate(governorate.name_ar, 'أإآٱةىًٌٍَُِّْٰـ', 'ااااهي'))",
    );
    expect(where).toContain(
      "LOWER(translate(governorate.name_en, 'أإآٱةىًٌٍَُِّْٰـ', 'ااااهي'))",
    );
    expect(parameters).toEqual({ searchTerm: "%اه%" });
  });
});
