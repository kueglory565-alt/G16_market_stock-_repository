function toProduct(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
    buyPrice: row.buy_price,
    sellPrice: row.sell_price,
    quantity: row.quantity,
    minQuantity: row.min_quantity,
  };
}

function productRepository(db) {
  function findAll() {
    const rows = db.prepare("SELECT * FROM products ORDER BY name").all();
    return rows.map(toProduct);
  }

  function findById(id) {
    return toProduct(db.prepare("SELECT * FROM products WHERE id = ?").get(id));
  }

  function findByName(name) {
    return toProduct(
      db.prepare("SELECT * FROM products WHERE name = ?").get(name),
    );
  }

  function insert({ name, unit, buyPrice, sellPrice, quantity, minQuantity }) {
    const info = db
      .prepare(
        `INSERT INTO products (name, unit, buy_price, sell_price, quantity, min_quantity)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(name, unit, buyPrice, sellPrice, quantity, minQuantity);
    return findById(Number(info.lastInsertRowid));
  }

  function update(id, { sellPrice, minQuantity }) {
    const current = findById(id);
    if (!current) {
      return null;
    }

    const nextSellPrice =
      sellPrice !== undefined ? sellPrice : current.sellPrice;
    const nextMinQuantity =
      minQuantity !== undefined ? minQuantity : current.minQuantity;

    db.prepare(
      `UPDATE products
       SET sell_price = ?, min_quantity = ?
       WHERE id = ?`,
    ).run(nextSellPrice, nextMinQuantity, id);

    return findById(id);
  }

  return { findAll, findById, findByName, insert, update };
}

module.exports = { productRepository, toProduct };
