jest.mock('../src/models/Secteur.model', () => ({
  findById: jest.fn(),
}));

jest.mock('../src/utils/sectorBoundaries', () => ({
  getBoundary: jest.fn(),
  hasBoundaryFeature: jest.fn(() => true),
  pointInGeometry: jest.fn(),
}));

const Secteur = require('../src/models/Secteur.model');
const boundaries = require('../src/utils/sectorBoundaries');
const secteurService = require('../src/services/secteur.service');

beforeEach(() => jest.resetAllMocks());

describe('assertLocationInSector', () => {
  const location = { type: 'Point', coordinates: [-7.6, 33.5] };

  beforeEach(() => {
    boundaries.hasBoundaryFeature.mockReturnValue(true);
    Secteur.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ code: 'CASA-CENTRE' }),
    });
  });

  test('rejects a location outside a sector when its boundary is configured', async () => {
    boundaries.getBoundary.mockReturnValue({ type: 'Polygon', coordinates: [] });
    boundaries.pointInGeometry.mockReturnValue(false);

    await expect(secteurService.assertLocationInSector('sector-id', location))
      .rejects.toMatchObject({ status: 400, message: expect.stringContaining('CASA-CENTRE') });
  });

  test('does not enforce missing geometry until real boundaries are supplied', async () => {
    boundaries.getBoundary.mockReturnValue(null);

    await expect(secteurService.assertLocationInSector('sector-id', location)).resolves.toBeUndefined();
    expect(boundaries.pointInGeometry).not.toHaveBeenCalled();
  });
});
