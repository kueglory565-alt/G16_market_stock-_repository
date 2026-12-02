const express = require("express");

function authRoutes(login) {
  const router = express.Router();
  router.post("/login", login);
  return router;
}

module.exports = { authRoutes };
