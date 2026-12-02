class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(400, "VALIDATION_ERROR", message);
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(404, "NOT_FOUND", message);
  }
}

class InsufficientStockError extends AppError {
  constructor(productName, available) {
    super(
      409,
      "INSUFFICIENT_STOCK",
      `Only ${available} ${productName} in stock`,
    );
  }
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  InsufficientStockError,
};
