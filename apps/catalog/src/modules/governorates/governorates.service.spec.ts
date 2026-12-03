import { CacheService } from '../../../../../libs/cache/src';
import { GovernorateRepository } from './domain/repositories/governorate.repository';
import { GovernoratesService } from './governorates.service';

describe('GovernoratesService search cache', () => {
  const repository = {
    findByName: jest.fn(),
  };
  const cache = {
    get: jest.fn(),
    getEpoch: jest.fn(),
    set: jest.fn(),
  };
  let service: GovernoratesService;

  beforeEach(() => {
    jest.clearAllMocks();
    cache.getEpoch.mockResolvedValue(null);
    service = new GovernoratesService(
      repository as unknown as GovernorateRepository,
      cache as unknown as CacheService,
    );
  });

  it('uses the repository without caching when the namespace epoch is unavailable', async () => {
    repository.findByName.mockResolvedValue(null);

    await expect(service.findByName('Alexandria')).resolves.toBeNull();

    expect(repository.findByName).toHaveBeenCalled();
    expect(cache.get).not.toHaveBeenCalled();
    expect(cache.set).not.toHaveBeenCalled();
  });
});
