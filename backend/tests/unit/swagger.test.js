const request = require("supertest");
const app = require("../../index");
const apiRouter = require("../../routes/api");

describe("Swagger & OpenAPI 3.0.3 Documentation Sync Test", () => {
  test("GET /api-docs serves Swagger UI HTML without authentication", async () => {
    const res = await request(app).get("/api-docs");
    expect(res.status).toBe(200);
    expect(res.text).toContain("SwaggerUIBundle");
  });

  test("GET /openapi.json serves valid OpenAPI 3.0.3 matching 100% of Express routes", async () => {
    const res = await request(app).get("/openapi.json");
    expect(res.status).toBe(200);

    const spec = res.body;
    expect(spec.openapi).toBe("3.0.3");
    expect(spec.servers[0].url).toBe("/api");
    expect(spec.components.securitySchemes.bearerAuth.scheme).toBe("bearer");

    const actualRoutes = apiRouter.stack
      .filter((layer) => layer.route)
      .flatMap((layer) =>
        Object.keys(layer.route.methods).map(
          (method) => `${method} ${layer.route.path.replace(/:(\w+)/g, "{$1}")}`
        )
      )
      .sort();

    const documentedRoutes = Object.entries(spec.paths)
      .flatMap(([routePath, ops]) => Object.keys(ops).map((method) => `${method} ${routePath}`))
      .sort();

    expect(documentedRoutes).toEqual(actualRoutes);
  });
});
