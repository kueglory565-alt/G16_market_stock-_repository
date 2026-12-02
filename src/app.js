const express = require("express");
const { AppError } = require("./errors");
const { createAuth } = require("./middleware/auth");
const { productRepository } = require("./repositories/productRepository");
const { userRepository } = require("./repositories/userRepository");
const { productService } = require("./services/productService");
const { productController } = require("./controllers/productController");
const { authRoutes } = require("./routes/auth");
const { productRoutes } = require("./routes/products");

function createApp(db, authOptions) {
  const app = express();
  const auth = createAuth(
    userRepository(db),
    authOptions && authOptions.sessionSecret,
  );

  app.use(express.json());
  app.use(express.static("public"));
  app.use("/api/auth", authRoutes(auth.login));
  app.use("/api", auth.authenticate);

  const repo = productRepository(db);
  const service = productService(repo);
  const controller = productController(service);

  app.use("/api/products", productRoutes(controller, auth.requireRole));

  app.use((err, req, res, next) => {
    if (res.headersSent) {
      return next(err);
    }
    if (err instanceof AppError) {
      return res.status(err.status).json({
        error: err.code,
        message: err.message,
      });
    }
    console.error(err);
    return res.status(500).json({
      error: "INTERNAL",
      message: "Something went wrong",
    });
  });

  return app;
}

module.exports = { createApp };
