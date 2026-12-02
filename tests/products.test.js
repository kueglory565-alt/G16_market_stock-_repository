const request = require("supertest");
const { createApp } = require("../src/app");
const { openDatabase } = require("../src/db");
const { hashPassword } = require("../src/security/password");
const { userRepository } = require("../src/repositories/userRepository");

describe("product API", () => {
  let db;
  let app;

  beforeEach(() => {
    db = openDatabase(":memory:");
    const users = userRepository(db);
    users.insert({
      phone: "670000000",
      passwordHash: hashPassword("demo-owner"),
      role: "owner",
    });
    users.insert({
      phone: "670000001",
      passwordHash: hashPassword("demo-staff"),
      role: "staff",
    });
    app = createApp(db, {
      sessionSecret: "test-session-secret-long-enough-123456789",
    });
  });

  afterEach(() => {
    db.close();
  });

  test("serves a landing page at the root URL", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/text\/html/);
    expect(response.text).toContain("Inventory overview");
    expect(response.text).toContain('src="/app.js"');

    const script = await request(app).get("/app.js");
    expect(script.status).toBe(200);
    expect(script.text).toContain("fetch(`/api/products${query}`)");
  });

  test("lists products", async () => {
    const response = await request(app).get("/api/products");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  test("issues a bearer token for valid owner credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      tokenType: "Bearer",
    });
    expect(response.body.accessToken).toMatch(
      /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/,
    );
  });

  test("accepts the example session secret for local development", async () => {
    const localApp = createApp(db, { sessionSecret: "change-me" });
    const response = await request(localApp)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });

    expect(response.status).toBe(200);
  });

  test("rejects invalid credentials and unconfigured login", async () => {
    const invalid = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "wrong" });

    expect(invalid.status).toBe(401);
    expect(invalid.body.error).toBe("INVALID_CREDENTIALS");

    const unconfiguredApp = createApp(db, { sessionSecret: "" });
    const unconfigured = await request(unconfiguredApp)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });

    expect(unconfigured.status).toBe(503);
    expect(unconfigured.body.error).toBe("AUTH_NOT_CONFIGURED");
  });

  test("rejects product writes for a valid non-owner session", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000001", password: "demo-staff" });

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .send({
        name: "Rice",
        unit: "bag",
        buyPrice: 100,
        sellPrice: 140,
      });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("FORBIDDEN");
  });

  test("creates and updates a product for an owner", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });
    const authorization = `Bearer ${login.body.accessToken}`;

    const created = await request(app)
      .post("/api/products")
      .set("Authorization", authorization)
      .send({
        name: "Rice",
        unit: "bag",
        buyPrice: 100,
        sellPrice: 140,
        quantity: 2,
        minQuantity: 5,
      });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      name: "Rice",
      sellPrice: 140,
      quantity: 2,
    });

    const updated = await request(app)
      .patch(`/api/products/${created.body.id}`)
      .set("Authorization", authorization)
      .send({ sellPrice: 150, minQuantity: 3 });

    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      sellPrice: 150,
      minQuantity: 3,
    });
  });

  test("filters low-stock products", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });

    await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .send({
        name: "Sugar",
        unit: "kg",
        buyPrice: 10,
        sellPrice: 15,
        quantity: 3,
        minQuantity: 5,
      });

    const low = await request(app).get("/api/products?low=true");
    const all = await request(app).get("/api/products");

    expect(low.body).toHaveLength(1);
    expect(all.body).toHaveLength(1);
  });

  test("rejects unauthorized writes and missing products", async () => {
    const unauthorized = await request(app)
      .post("/api/products")
      .set("x-role", "owner")
      .send({
        name: "Rice",
        unit: "bag",
        buyPrice: 100,
        sellPrice: 140,
      });

    expect(unauthorized.status).toBe(401);

    const invalidToken = await request(app)
      .post("/api/products")
      .set("Authorization", "Bearer not-a-real-token")
      .send({
        name: "Rice",
        unit: "bag",
        buyPrice: 100,
        sellPrice: 140,
      });

    expect(invalidToken.status).toBe(401);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });
    const [payload, signature] = login.body.accessToken.split(".");
    const changedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
    const tampered = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${payload}.${changedSignature}`)
      .send({
        name: "Rice",
        unit: "bag",
        buyPrice: 100,
        sellPrice: 140,
      });

    expect(tampered.status).toBe(401);

    const missing = await request(app).get("/api/products/999");
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe("NOT_FOUND");
  });

  test("validates required and whole-number fields", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });

    const invalid = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .send({ name: "Rice", unit: "bag", buyPrice: -1, sellPrice: 10 });

    expect(invalid.status).toBe(400);
    expect(invalid.body.error).toBe("VALIDATION_ERROR");
  });

  test('returns a clear 400 for PATCH sellPrice "abc"', async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ phone: "670000000", password: "demo-owner" });
    const authorization = `Bearer ${login.body.accessToken}`;
    const created = await request(app)
      .post("/api/products")
      .set("Authorization", authorization)
      .send({
        name: "Rice",
        unit: "bag",
        buyPrice: 100,
        sellPrice: 140,
      });

    const response = await request(app)
      .patch(`/api/products/${created.body.id}`)
      .set("Authorization", authorization)
      .send({ sellPrice: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
    expect(response.body.message).toContain("sellPrice");
  });
});
