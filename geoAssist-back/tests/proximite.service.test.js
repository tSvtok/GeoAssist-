jest.mock('../src/models/Intervention.model', () => ({
  aggregate: jest.fn(),
  exists: jest.fn(),
}));

const Intervention = require('../src/models/Intervention.model');
const proximiteService = require('../src/services/proximite.service');

beforeEach(() => jest.clearAllMocks());

describe('proximite service', () => {
  test('the nearby pipeline includes intervention coordinates for the map', () => {
    const pipeline = proximiteService.buildPipeline([-7.5898, 33.5731], 10);
    const project = pipeline[pipeline.length - 1].$project;

    expect(project.location).toBe(1);
    expect(project.statut).toBe(1);
  });

  test('findNearby remains viewable while the technician is unavailable', async () => {
    const technician = {
      _id: 'tech-1',
      disponible: false,
      location: { type: 'Point', coordinates: [-7.5898, 33.5731] },
    };
    Intervention.aggregate.mockResolvedValue([]);

    await expect(proximiteService.findNearby(technician, 10)).resolves.toEqual([]);
    expect(Intervention.aggregate).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ $geoNear: expect.objectContaining({ maxDistance: 10000 }) }),
      ])
    );
  });

  test('findNearby requires a recorded technician position', async () => {
    await expect(proximiteService.findNearby({ disponible: true }, 10)).rejects.toMatchObject({ status: 403 });
    expect(Intervention.aggregate).not.toHaveBeenCalled();
  });
});
