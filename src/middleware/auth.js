const { createHmac, timingSafeEqual } = require("node:crypto");
const { verifyPassword } = require("../security/password");

function signPayload(payload, secret) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function createSessionToken(user, secret) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: user.role,
    }),
  ).toString("base64url");
  return `${payload}.${signPayload(payload, secret)}`;
}

function verifySessionToken(token, secret) {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;

  const expected = Buffer.from(signPayload(payload, secret), "base64url");
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  let claims;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (
    !claims ||
    typeof claims !== "object" ||
    !Number.isInteger(claims.sub) ||
    !["owner", "staff"].includes(claims.role)
  ) {
    return null;
  }
  return { id: claims.sub, role: claims.role };
}

function createAuth(users, secret = process.env.SESSION_SECRET) {
  const hasSecret = typeof secret === "string" && secret.trim().length > 0;

  function login(req, res) {
    if (!hasSecret) {
      return res.status(503).json({
        error: "AUTH_NOT_CONFIGURED",
        message: "Session signing is not configured",
      });
    }

    const { phone, password } = req.body || {};
    if (typeof phone !== "string" || typeof password !== "string") {
      return res.status(401).json({
        error: "INVALID_CREDENTIALS",
        message: "Invalid phone or password",
      });
    }

    const user = users.findByPhone(phone);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        error: "INVALID_CREDENTIALS",
        message: "Invalid phone or password",
      });
    }

    const accessToken = createSessionToken(user, secret);
    return res.json({
      accessToken,
      tokenType: "Bearer",
    });
  }

  function authenticate(req, res, next) {
    const authorization = req.get("authorization") || "";
    const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(
      authorization,
    );
    if (hasSecret && match) {
      req.user = verifySessionToken(match[1], secret);
    }
    next();
  }

  function requireRole(role) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({
          error: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }
      if (req.user.role !== role) {
        return res.status(403).json({
          error: "FORBIDDEN",
          message: "Insufficient permissions",
        });
      }
      next();
    };
  }

  return { login, authenticate, requireRole };
}

module.exports = { createAuth };
