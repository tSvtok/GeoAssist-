class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
  static badRequest(m = 'Bad request') { return new AppError(m, 400); }
  static unauthorized(m = 'Unauthorized') { return new AppError(m, 401); }
  static forbidden(m = 'Forbidden') { return new AppError(m, 403); }
  static notFound(m = 'Not found') { return new AppError(m, 404); }
  static conflict(m = 'Conflict') { return new AppError(m, 409); }
}
module.exports = AppError;
