const { openDatabase } = require("../src/db");
const { hashPassword } = require("../src/security/password");
const { productRepository } = require("../src/repositories/productRepository");
const { userRepository } = require("../src/repositories/userRepository");

const demoUsers = [
  { phone: "670000000", password: "demo-owner", role: "owner" },
  { phone: "670000001", password: "demo-staff", role: "staff" },
];

const demoProducts = [
  {
    name: "Rice",
    unit: "bag",
    buyPrice: 1200,
    sellPrice: 1500,
    quantity: 18,
    minQuantity: 5,
  },
  {
    name: "Sugar (1 kg)",
    unit: "kg",
    buyPrice: 750,
    sellPrice: 900,
    quantity: 3,
    minQuantity: 5,
  },
  {
    name: "Oil",
    unit: "litre",
    buyPrice: 1100,
    sellPrice: 1300,
    quantity: 12,
    minQuantity: 4,
  },
];

function seedDatabase(db) {
  const users = userRepository(db);
  const products = productRepository(db);

  db.exec("BEGIN");
  try {
    for (const user of demoUsers) {
      if (!users.findByPhone(user.phone)) {
        users.insert({
          phone: user.phone,
          passwordHash: hashPassword(user.password),
          role: user.role,
        });
      }
    }

    for (const product of demoProducts) {
      if (!products.findByName(product.name)) {
        products.insert(product);
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

if (require.main === module) {
  const db = openDatabase();
  try {
    seedDatabase(db);
    console.log("Demo users and products are ready.");
  } finally {
    db.close();
  }
}

module.exports = { seedDatabase };
