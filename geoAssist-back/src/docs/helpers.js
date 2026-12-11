/** Small builders so the path files stay short and DRY. */
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const param = (name) => ({ $ref: `#/components/parameters/${name}` });
const json = (schema) => ({ 'application/json': { schema } });

const requestBody = (schemaName, example) => ({
  required: true,
  content: { 'application/json': { schema: ref(schemaName), ...(example && { example }) } },
});

const response = (description, schema, status = '200') => ({
  [status]: { description, content: json(schema) },
});

const ERROR_RESPONSES = { 400: 'BadRequest', 401: 'Unauthorized', 403: 'Forbidden', 404: 'NotFound', 409: 'Conflict' };
const errors = (...codes) =>
  Object.fromEntries(codes.map((c) => [String(c), { $ref: `#/components/responses/${ERROR_RESPONSES[c]}` }]));

module.exports = { ref, param, json, requestBody, response, errors };