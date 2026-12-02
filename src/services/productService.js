const { ValidationError, NotFoundError } = require("../errors");

function isLow(product) {
  return product.quantity <= product.minQuantity;
}

function requireWholeNumber(field, value) {
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${field} must be a whole number, 0 or more`);
  }
}

function productService(repo) {
  function list({ lowOnly = false } = {}) {
    const products = repo.findAll();
    return lowOnly ? products.filter(isLow) : products;
  }

  function get(id) {
    const product = repo.findById(id);
    if (!product) throw new NotFoundError(`No product with id ${id}`);
    return product;
  }

  function create(input) {
    const {
      name,
      unit,
      buyPrice,
      sellPrice,
      quantity = 0,
      minQuantity = 0,
    } = input;
    if (!name || !unit) {
      throw new ValidationError("Name and unit are required");
    }
    requireWholeNumber("buyPrice", buyPrice);
    requireWholeNumber("sellPrice", sellPrice);
    requireWholeNumber("quantity", quantity);
    requireWholeNumber("minQuantity", minQuantity);
    return repo.insert({
      name: name.trim(),
      unit,
      buyPrice,
      sellPrice,
      quantity,
      minQuantity,
    });
  }

  function update(id, input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new ValidationError("Request body must be a JSON object");
    }

    const fields = Object.keys(input);
    if (
      fields.length === 0 ||
      fields.some((field) => !["sellPrice", "minQuantity"].includes(field))
    ) {
      throw new ValidationError(
        "Only sellPrice and minQuantity can be updated",
      );
    }

    if (input.sellPrice !== undefined) {
      requireWholeNumber("sellPrice", input.sellPrice);
    }
    if (input.minQuantity !== undefined) {
      requireWholeNumber("minQuantity", input.minQuantity);
    }

    const product = repo.update(id, input);
    if (!product) throw new NotFoundError(`No product with id ${id}`);
    return product;
  }

  return { list, get, create, update };
}

module.exports = { productService, isLow };
