const { getBoundary, hasBoundaryFeature, pointInGeometry } = require('../src/utils/sectorBoundaries');

const polygon = (rings) => ({ type: 'Polygon', coordinates: rings });
const square = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]];

describe('sector boundaries', () => {
  test('the three required sectors have generated polygon boundaries', () => {
    const knownSitePoints = {
      'CASA-CENTRE': [-7.6361, 33.5847],
      'CASA-NORD': [-7.539, 33.608],
      'CASA-SUD': [-7.65, 33.45],
    };

    for (const [code, point] of Object.entries(knownSitePoints)) {
      expect(hasBoundaryFeature(code)).toBe(true);
      expect(['Polygon', 'MultiPolygon']).toContain(getBoundary(code)?.type);
      expect(pointInGeometry(point, getBoundary(code))).toBe(true);
    }
  });

  test('accepts points inside or on a Polygon boundary and rejects points outside', () => {
    const geometry = polygon([square]);

    expect(pointInGeometry([2, 2], geometry)).toBe(true);
    expect(pointInGeometry([0, 2], geometry)).toBe(true);
    expect(pointInGeometry([5, 2], geometry)).toBe(false);
  });

  test('excludes polygon holes and accepts points inside any MultiPolygon part', () => {
    const hole = [[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]];
    const withHole = polygon([square, hole]);
    const multipart = { type: 'MultiPolygon', coordinates: [[square], [[[10, 10], [12, 10], [12, 12], [10, 12], [10, 10]]] ] };

    expect(pointInGeometry([2, 2], withHole)).toBe(false);
    expect(pointInGeometry([11, 11], multipart)).toBe(true);
    expect(pointInGeometry([6, 6], multipart)).toBe(false);
  });
});
