/**
 * Unit tests (no database): the Intervention model is mocked.
 *  1. a valid prise en charge prepares the status, technician and history updates
 *  2. an unavailable OR busy technician cannot take a request (parameterized)
 *  3. the assigned technician cannot close an intervention still AFFECTEE
 */
jest.mock('../src/models/Intervention.model', () => ({
  find: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findById: jest.fn(),
  exists: jest.fn(),
}));

const Intervention = require('../src/models/Intervention.model');
const interventionService = require('../src/services/intervention.service');

const POSITION = { type: 'Point', coordinates: [-7.5898, 33.5731] };
const technicien = (overrides = {}) => ({ _id: 'tech-1', disponible: true, location: POSITION, ...overrides });

beforeEach(() => jest.resetAllMocks());

describe('listForTechnicianMap', () => {
  test('returns only map fields for interventions of every status', async () => {
    const records = [{ _id: 'inter-1', titre: 'Panne', statut: 'A_PRENDRE_EN_CHARGE', location: POSITION }];
    const query = {
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(records),
    };
    Intervention.find.mockReturnValue(query);

    await expect(interventionService.listForTechnicianMap()).resolves.toBe(records);
    expect(Intervention.find).toHaveBeenCalledWith({});
    expect(query.select).toHaveBeenCalledWith('_id titre statut location');
  });
});

describe('prendreEnCharge', () => {
  test('a valid prise en charge prepares the status, technician and history entry', async () => {
    Intervention.exists.mockResolvedValue(null); // no active mission
    const populated = { statut: 'AFFECTEE' };
    Intervention.findOneAndUpdate.mockResolvedValue({ populate: jest.fn().mockResolvedValue(populated) });

    const result = await interventionService.prendreEnCharge(technicien(), 'inter-1', 10);

    expect(result).toBe(populated);
    const [filter, update] = Intervention.findOneAndUpdate.mock.calls[0];
    expect(filter).toMatchObject({ _id: 'inter-1', statut: 'A_PRENDRE_EN_CHARGE' });
    expect(filter.location.$geoWithin).toBeDefined();                      // radius re-checked by the server
    expect(update.$set).toEqual({ statut: 'AFFECTEE', technicien: 'tech-1' });
    expect(update.$push.historique).toMatchObject({ statut: 'AFFECTEE', acteur: 'tech-1' });
  });

  test.each([
    ['unavailable technician', technicien({ disponible: false }), null],
    ['technician already busy', technicien(), { _id: 'active-mission' }],
  ])('%s cannot take a new intervention', async (_label, user, activeMission) => {
    Intervention.exists.mockResolvedValue(activeMission);

    await expect(interventionService.prendreEnCharge(user, 'inter-1', 10)).rejects.toMatchObject({ status: 403 });
    expect(Intervention.findOneAndUpdate).not.toHaveBeenCalled();           // nothing is written
  });
});

describe('changerStatut', () => {
  test('an unknown API status is rejected before a database update', async () => {
    await expect(interventionService.changerStatut(technicien(), 'inter-1', 'inconnue')).rejects.toMatchObject({ status: 400 });
    expect(Intervention.findById).not.toHaveBeenCalled();
    expect(Intervention.findOneAndUpdate).not.toHaveBeenCalled();
  });

  test('the assigned technician cannot close an intervention still AFFECTEE', async () => {
    Intervention.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ technicien: 'tech-1', statut: 'AFFECTEE' }),
    });

    await expect(interventionService.changerStatut(technicien(), 'inter-1', 'terminee')).rejects.toMatchObject({ status: 409 });
    expect(Intervention.findOneAndUpdate).not.toHaveBeenCalled();
  });
});