const express = require("express");

function productRoutes(controller, requireRole) {
  const router = express.Router();
  router.get("/", controller.list);
  router.get("/:id", controller.get);
  router.post("/", requireRole("owner"), controller.create);
  router.patch("/:id", requireRole("owner"), controller.patch);
  return router;
}

module.exports = { productRoutes };
