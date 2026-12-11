/**
 * Documentation quality gate (no database needed):
 *  1. the OpenAPI document is valid
 *  2. every route declared in src/routes is documented, and nothing documented is missing in the code
 *  3. every operation is protected, except login
 */
const fs = require('fs');
const path = require('path');
const SwaggerParser = require('@apidevtools/swagger-parser');
const openapi = require('../src/docs/openapi');

const ROUTES_DIR = path.join(__dirname, '../src/routes');
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

/** Reads src/routes/index.js (mount points) and every *.routes.js file => ["GET /auth/login", ...] */
function routesFromCode() {
  const index = fs.readFileSync(path.join(ROUTES_DIR, 'index.js'), 'utf8');
  const mounts = [...index.matchAll(/router\.use\('(\/[^']+)',\s*require\('\.\/([\w.]+)'\)\)/g)];

  const found = [];
  for (const [, prefix, file] of mounts) {
    const source = fs.readFileSync(path.join(ROUTES_DIR, `${file}.js`), 'utf8');
    for (const [, method, routePath] of source.matchAll(/router\.(get|post|put|patch|delete)\(\s*'([^']*)'/g)) {
      const full = (prefix + (routePath === '/' ? '' : routePath)).replace(/:(\w+)/g, '{$1}');
      found.push(`${method.toUpperCase()} ${full}`);
    }
  }
  return found.sort();
}

function routesFromSpec() {
  return Object.entries(openapi.paths)
    .flatMap(([p, ops]) => Object.keys(ops).filter((m) => METHODS.includes(m)).map((m) => `${m.toUpperCase()} ${p}`))
    .sort();
}

describe('OpenAPI documentation', () => {
  test('the document is a valid OpenAPI 3 specification', async () => {
    const copy = JSON.parse(JSON.stringify(openapi)); // the parser mutates what it validates
    await expect(SwaggerParser.validate(copy)).resolves.toBeDefined();
  });

  test('every route of the code is documented, and every documented route exists', () => {
    const code = routesFromCode();
    expect(code.length).toBeGreaterThan(10);            // sanity: the scan really found the routes
    expect(routesFromSpec()).toEqual(code);
  });

  test('every operation is described and protected (except login)', () => {
    for (const [p, ops] of Object.entries(openapi.paths)) {
      for (const [method, op] of Object.entries(ops)) {
        const label = `${method.toUpperCase()} ${p}`;
        expect({ label, tags: !!op.tags?.length, summary: !!op.summary, responses: !!op.responses }).toEqual({ label, tags: true, summary: true, responses: true });

        const isLogin = p === '/auth/login';
        if (isLogin) expect(op.security).toEqual([]);          // public
        else {
          expect(op.security).toBeUndefined();                  // inherits the global bearerAuth
          expect(op.responses['401']).toBeDefined();
        }
      }
    }
  });
});