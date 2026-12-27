const categoryService = require("../../services/categoryService");
const profileService = require("../../services/profileService");
const categoryRepository = require("../../repositories/categoryRepository");
const userRepository = require("../../repositories/userRepository");

describe("Unit Test: CategoryService & ProfileService", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("categoryService.update: blocks modifying built-in system category (403)", async () => {
    jest.spyOn(categoryRepository, "findById").mockResolvedValue({
      id: "c0000000-0000-4000-8000-000000000001",
      userId: null,
      name: "Dana Darurat",
      type: "SAVING",
    });

    await expect(
      categoryService.update("u1", "c0000000-0000-4000-8000-000000000001", { name: "Ubah" })
    ).rejects.toMatchObject({ statusCode: 403, code: "BUILTIN_CATEGORY_READONLY" });
  });

  test("categoryService.remove: blocks deleting category still referenced by records (409)", async () => {
    jest.spyOn(categoryRepository, "findById").mockResolvedValue({
      id: "c1",
      userId: "u1",
      name: "Fotografi",
      type: "EXPENSE",
    });
    jest.spyOn(categoryRepository, "countReferences").mockResolvedValue({
      targets: 0,
      transactions: 3,
      budgets: 0,
      total: 3,
    });

    await expect(categoryService.remove("u1", "c1")).rejects.toMatchObject({
      statusCode: 409,
      code: "CATEGORY_IN_USE",
    });
  });

  test("profileService.updateProfile: updates name and preferences without modifying email", async () => {
    const updateSpy = jest.spyOn(userRepository, "updateById").mockResolvedValue({
      id: "u1",
      name: "Rido Hikmat",
      email: "standard@savers.app",
      role: "STANDARD",
      isActive: true,
      preferences: { currency: "IDR", theme: "dark" },
      createdAt: new Date(),
    });

    const result = await profileService.updateProfile("u1", {
      name: "  Rido Hikmat  ",
      preferences: { currency: "IDR", theme: "dark" },
    });

    expect(updateSpy).toHaveBeenCalledWith("u1", {
      name: "Rido Hikmat",
      preferences: { currency: "IDR", theme: "dark" },
    });
    expect(result.name).toBe("Rido Hikmat");
    expect(result.email).toBe("standard@savers.app");
  });
});
