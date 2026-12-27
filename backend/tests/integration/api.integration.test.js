process.env.NODE_ENV = "test";
process.env.AUTH_RATE_LIMIT_MAX = "5";
process.env.AUTH_RATE_LIMIT_WINDOW_SEC = "60";
process.env.OPENROUTER_API_KEY = "";

const request = require("supertest");
const app = require("../../index");
const { signAccessToken } = require("../../utils/token");
const { authRateLimiter, apiRateLimiter } = require("../../middlewares/rateLimitMiddleware");

const authService = require("../../services/authService");
const budgetService = require("../../services/budgetService");
const dashboardService = require("../../services/dashboardService");
const userRepository = require("../../repositories/userRepository");

describe("Integration Test: Savers RESTful API (Supertest)", () => {
  const stdUser = {
    id: "11111111-1111-4111-8111-111111110001",
    email: "standard@savers.app",
    role: "STANDARD",
  };
  const proUser = {
    id: "22222222-2222-4222-8222-222222220002",
    email: "pro@savers.app",
    role: "PRO",
  };

  let stdToken;
  let proToken;

  beforeEach(() => {
    authRateLimiter.resetStore();
    apiRateLimiter.resetStore();
    stdToken = signAccessToken(stdUser);
    proToken = signAccessToken(proUser);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("GET /api/health returns 200 UP", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("UP");
  });

  test("POST /api/auth/register rejects invalid payload with 422 VALIDATION_ERROR", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "",
      email: "bukan-email",
      password: "123",
      confirm_password: "456",
    });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  test("POST /api/auth/register returns 201 Created for valid input", async () => {
    jest.spyOn(authService, "register").mockResolvedValue({
      user: { ...stdUser, name: "Ridho Faiq" },
      access_token: stdToken,
      refresh_token: "r".repeat(64),
      token_type: "Bearer",
      expires_in: "15m",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Ridho Faiq",
      email: "standard@savers.app",
      password: "Password123!",
      confirm_password: "Password123!",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.access_token).toBeTruthy();
  });

  test("POST /api/auth/login enforces rate limiting with 429 and Retry-After header", async () => {
    jest.spyOn(authService, "login").mockResolvedValue({
      user: stdUser,
      access_token: stdToken,
      refresh_token: "r".repeat(64),
      token_type: "Bearer",
    });

    for (let i = 0; i < 5; i += 1) {
      const okRes = await request(app)
        .post("/api/auth/login")
        .send({ email: "standard@savers.app", password: "Password123!" });
      expect(okRes.status).toBe(200);
    }

    const limitedRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "standard@savers.app", password: "Password123!" });

    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers["retry-after"]).toBeTruthy();
    expect(limitedRes.body.code).toBe("RATE_LIMIT_EXCEEDED");
  });

  test("GET /api/dashboard rejects unauthenticated request with 401", async () => {
    const res = await request(app).get("/api/dashboard");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("AUTH_HEADER_MISSING");
  });

  test("GET /api/budgets enforces RBAC: 403 for STANDARD, 200 for PRO", async () => {
    jest.spyOn(userRepository, "findRoleStatusById").mockImplementation(async (id) => {
      if (id === proUser.id) return { id: proUser.id, role: "PRO", isActive: true };
      return { id: stdUser.id, role: "STANDARD", isActive: true };
    });
    jest.spyOn(budgetService, "list").mockResolvedValue([
      {
        id: "b2222222-2222-4222-8222-222222220001",
        limit_amount: 1500000,
        spent_amount: 450000,
        alert_status: "NORMAL",
      },
    ]);

    const stdRes = await request(app)
      .get("/api/budgets")
      .set("Authorization", `Bearer ${stdToken}`);
    expect(stdRes.status).toBe(403);
    expect(stdRes.body.code).toBe("FORBIDDEN_ROLE");

    const proRes = await request(app)
      .get("/api/budgets")
      .set("Authorization", `Bearer ${proToken}`);
    expect(proRes.status).toBe(200);
    expect(proRes.body.success).toBe(true);
    expect(proRes.body.data).toHaveLength(1);
  });

  test("POST /api/chat returns contextual Savers AI Assistant reply (200)", async () => {
    jest.spyOn(dashboardService, "getSummary").mockResolvedValue({
      role: "STANDARD",
      period: { month: 12, year: 2026, timezone: "Asia/Jakarta" },
      total_savings: 500000,
      monthly_income: 2500000,
      monthly_expense: 35000,
      monthly_deposit: 500000,
      net_cashflow: 2465000,
      target_counts: { total: 1, active: 1, completed: 0, paused: 0 },
      priority_targets: [
        {
          title: "Dana Darurat",
          current_amount: 500000,
          target_amount: 15000000,
          progress_percent: 3.33,
          deadline: "2027-12-31",
        },
      ],
    });

    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${stdToken}`)
      .send({ message: "Bagaimana progres tabungan saya bulan ini?" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).toContain("Dana Darurat");
  });

  test("Unknown endpoint returns 404 JSON envelope", async () => {
    const res = await request(app).get("/api/tidak-ada");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("NOT_FOUND");
  });

  test("Static /uploads path is NOT publicly exposed (404)", async () => {
    const res = await request(app).get("/uploads/.gitkeep");
    expect(res.status).toBe(404);
  });

  test("Invalid x-gateway-secret from gateway proxy is rejected with 403", async () => {
    const res = await request(app)
      .get("/api/dashboard")
      .set("x-gateway-proxy", "savers-vercel-middleware")
      .set("x-gateway-secret", "wrong-secret")
      .set("Authorization", `Bearer ${stdToken}`);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("INVALID_GATEWAY_SECRET");
  });

  test("POST /api/transactions/receipt rejects non-image file with 400 INVALID_FILE_TYPE", async () => {
    const res = await request(app)
      .post("/api/transactions/receipt")
      .set("Authorization", `Bearer ${stdToken}`)
      .attach("receipt", Buffer.from("not-an-image"), {
        filename: "exploit.txt",
        contentType: "text/plain",
      });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_FILE_TYPE");
  });
});
