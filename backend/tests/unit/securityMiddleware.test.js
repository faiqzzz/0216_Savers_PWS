const authMiddleware = require("../../middlewares/authMiddleware");
const { requireRole } = require("../../middlewares/rbacMiddleware");
const { createRateLimiter } = require("../../middlewares/rateLimitMiddleware");
const userRepository = require("../../repositories/userRepository");
const { signAccessToken } = require("../../utils/token");

describe("Unit Test: Security Middlewares (JWT, Real-time DB RBAC, Rate Limiting)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("authMiddleware: rejects missing Authorization header with 401", () => {
    const req = { headers: {} };
    const next = jest.fn();

    authMiddleware(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 401,
      code: "AUTH_HEADER_MISSING",
    });
  });

  test("authMiddleware: attaches req.user for valid JWT Bearer token", () => {
    const token = signAccessToken({
      id: "11111111-1111-4111-8111-111111110001",
      email: "standard@savers.app",
      role: "STANDARD",
    });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();

    authMiddleware(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: "11111111-1111-4111-8111-111111110001",
      email: "standard@savers.app",
      role: "STANDARD",
    });
  });

  test("rbacMiddleware: verifies users.role directly from DB and rejects downgraded user (403)", async () => {
    const spy = jest.spyOn(userRepository, "findRoleStatusById").mockResolvedValue({
      id: "u1",
      role: "STANDARD",
      isActive: true,
    });

    const middleware = requireRole("PRO");
    const req = { user: { id: "u1", role: "PRO" } };
    const next = jest.fn();

    await middleware(req, {}, next);

    expect(spy).toHaveBeenCalledWith("u1");
    expect(next.mock.calls[0][0]).toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN_ROLE",
    });
  });

  test("rateLimitMiddleware: allows up to max requests, then returns 429 + Retry-After", () => {
    const limiter = createRateLimiter({ max: 2, windowSec: 60, keyPrefix: "test-rl" });
    const makeRes = () => {
      const headers = {};
      return {
        headers,
        statusCode: 200,
        body: null,
        setHeader(k, v) {
          headers[k] = v;
        },
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.body = payload;
          return this;
        },
      };
    };

    const req = { headers: {}, ip: "127.0.0.1" };
    const next1 = jest.fn();
    const next2 = jest.fn();
    const next3 = jest.fn();

    limiter(req, makeRes(), next1);
    limiter(req, makeRes(), next2);
    expect(next1).toHaveBeenCalledTimes(1);
    expect(next2).toHaveBeenCalledTimes(1);

    const res3 = makeRes();
    limiter(req, res3, next3);
    expect(next3).not.toHaveBeenCalled();
    expect(res3.statusCode).toBe(429);
    expect(res3.headers["Retry-After"]).toBeTruthy();
    expect(res3.body.code).toBe("RATE_LIMIT_EXCEEDED");
  });
});
