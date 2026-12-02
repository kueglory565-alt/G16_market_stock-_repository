const request = require("supertest");
const { createApp } = require("../src/app");
const { openDatabase } = require("../src/db");
const { verifyPassword } = require("../src/security/password");
const { seedDatabase } = require("../scripts/seed");

describe("demo data seeding", () => {
  let db;

  beforeEach(() => {
    db = openDatabase(":memory:");
  });

  afterEach(() => {
    db.close();
  });

  test("seeds users and products idempotently with hashed passwords", () => {
    seedDatabase(db);
    seedDatabase(db);

    const owner = db
      .prepare("SELECT password_hash, role FROM users WHERE phone = ?")
      .get("670000000");
    const userCount = db.prepare("SELECT COUNT(*) AS count FROM users").get();
    const productCount = db
      .prepare("SELECT COUNT(*) AS count FROM products")
      .get();

    expect(owner.role).toBe("owner");
    expect(owner.password_hash).not.toBe("demo-owner");
    expect(verifyPassword("demo-owner", owner.password_hash)).toBe(true);
    expect(userCount.count).toBe(2);
    expect(productCount.count).toBe(3);
  });

  test("seeded owner can log in and create a product", async () => {
    seedDatabase(db);
    const app = createApp(db, {
      sessionSecret: "test-session-secret-long-enough-123456789",
    });

    const login = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });

    expect(login.status).toBe(200);
    const created = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .send({
        name: "Beans",
        unit: "kg",
        buyPrice: 300,
        sellPrice: 400,
      });

    expect(created.status).toBe(201);
    expect(created.body.name).toBe("Beans");
  });
});
