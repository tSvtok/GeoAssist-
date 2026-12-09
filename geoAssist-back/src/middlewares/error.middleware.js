/**
 * Centralized error handler. Converts known library errors to the right HTTP code:
 *  400 validation / bad cast / malformed JSON, 409 duplicate key, else err.status or 500.
 */
function toHttpError(err) {
  if (err.status) return { status: err.status, message: err.message };

  if (err.name === 'ValidationError') {
    return { status: 400, message: Object.values(err.errors).map((e) => e.message).join('; ') };
  }
  if (err.name === 'CastError') {
    return { status: 400, message: `Invalid value for "${err.path}"` };
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    return { status: 409, message: `Duplicate ${field}` };
  }
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'Malformed JSON body' };
  }
  return { status: 500, message: 'Internal server error' };
}

module.exports = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  const { status, message } = toHttpError(err);
  if (status === 500) console.error(err);
  res.status(status).json({ message });
};
