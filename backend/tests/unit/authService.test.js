const bcrypt = require("bcrypt");
const env = require("../../config/env");
const { sequelize } = require("../../config/db");
const authService = require("../../services/authService");
const userRepository = require("../../repositories/userRepository");
const refreshTokenRepository = require("../../repositories/refreshTokenRepository");
const { hashToken } = require("../../utils/token");

describe("Unit Test: AuthService (bcrypt, JWT, Refresh Rotation, Replay Detection, Switch Plan)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    env.enablePlanSimulation = true;
  });

  test("register: hashes password with bcrypt, sets STANDARD role, and returns token pair", async () => {
    jest.spyOn(sequelize, "transaction").mockImplementation(async (cb) => cb({}));
    jest.spyOn(userRepository, "findByEmail").mockResolvedValue(null);
    const createUserSpy = jest.spyOn(userRepository, "create").mockImplementation(async (data) => ({
      id: "11111111-1111-4111-8111-111111110001",
      ...data,
      createdAt: new Date(),
    }));
    const createTokenSpy = jest
      .spyOn(refreshTokenRepository, "create")
      .mockResolvedValue({ id: "rt-1" });

    const result = await authService.register({
      name: "Ridho Faiq",
      email: "  RIDHO@savers.app ",
      password: "Password123!",
    });

    expect(result.user.email).toBe("ridho@savers.app");
    expect(result.user.role).toBe("STANDARD");
    expect(result.access_token).toBeTruthy();
    expect(result.refresh_token).toHaveLength(64);

    const createdPayload = createUserSpy.mock.calls[0][0];
    expect(createdPayload.passwordHash).not.toBe("Password123!");
    expect(await bcrypt.compare("Password123!", createdPayload.passwordHash)).toBe(true);
    expect(createTokenSpy).toHaveBeenCalledTimes(1);
  });

  test("register: rejects duplicate email with 409 Conflict", async () => {
    jest.spyOn(userRepository, "findByEmail").mockResolvedValue({ id: "existing-id" });

    await expect(
      authService.register({
        name: "Ridho",
        email: "standard@savers.app",
        password: "Password123!",
      })
    ).rejects.toMatchObject({ statusCode: 409, code: "EMAIL_ALREADY_EXISTS" });
  });

  test("login: returns 401 for wrong password", async () => {
    const hash = await bcrypt.hash("CorrectPass123!", 4);
    jest.spyOn(userRepository, "findByEmail").mockResolvedValue({
      id: "u1",
      email: "standard@savers.app",
      passwordHash: hash,
      role: "STANDARD",
      isActive: true,
    });

    await expect(
      authService.login({ email: "standard@savers.app", password: "WrongPassword!" })
    ).rejects.toMatchObject({ statusCode: 401, code: "INVALID_CREDENTIALS" });
  });

  test("refresh: rotates valid token (revokes old & creates new)", async () => {
    const rawToken = "a".repeat(64);
    jest.spyOn(sequelize, "transaction").mockImplementation(async (cb) => cb({}));
    jest.spyOn(refreshTokenRepository, "findByTokenHash").mockResolvedValue({
      id: "rt-old",
      userId: "u1",
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 3600_000),
      revokedAt: null,
      user: { id: "u1", name: "Ridho", email: "standard@savers.app", role: "STANDARD", isActive: true },
    });
    const revokeSpy = jest.spyOn(refreshTokenRepository, "revokeById").mockResolvedValue({});
    const createTokenSpy = jest.spyOn(refreshTokenRepository, "create").mockResolvedValue({});

    const result = await authService.refresh({ refresh_token: rawToken });

    expect(revokeSpy).toHaveBeenCalledWith("rt-old", expect.anything());
    expect(createTokenSpy).toHaveBeenCalledTimes(1);
    expect(result.refresh_token).not.toBe(rawToken);
    expect(result.access_token).toBeTruthy();
  });

  test("refresh: detects replay attack on revoked token and revokes ALL active user sessions (fail-closed)", async () => {
    const reusedToken = "b".repeat(64);
    jest.spyOn(refreshTokenRepository, "findByTokenHash").mockResolvedValue({
      id: "rt-revoked",
      userId: "u1",
      tokenHash: hashToken(reusedToken),
      expiresAt: new Date(Date.now() + 3600_000),
      revokedAt: new Date(Date.now() - 10_000),
      user: { id: "u1", isActive: true },
    });
    const revokeAllSpy = jest
      .spyOn(refreshTokenRepository, "revokeAllActiveForUser")
      .mockResolvedValue({ count: 2 });

    await expect(authService.refresh({ refresh_token: reusedToken })).rejects.toMatchObject({
      statusCode: 401,
      code: "REFRESH_TOKEN_REUSE_DETECTED",
    });

    expect(revokeAllSpy).toHaveBeenCalledWith("u1");
  });

  test("switchPlan: blocks with 403 when ENABLE_PLAN_SIMULATION=false", async () => {
    env.enablePlanSimulation = false;

    await expect(authService.switchPlan("u1", "PRO")).rejects.toMatchObject({
      statusCode: 403,
      code: "PLAN_SIMULATION_DISABLED",
    });
  });
});
