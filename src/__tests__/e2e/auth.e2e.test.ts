import request from "supertest";
import app from "../../app";
import prisma from "../../core/database/prisma";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../../../.env.test") });

jest.setTimeout(30000);

describe("Auth E2E", () => {
  let accessToken: string;
  let refreshToken: string;
  let dbAvailable = false;

  beforeAll(async () => {
    try {
      await prisma.$connect();
      dbAvailable = true;
    } catch {
      console.warn("⚠️  PostgreSQL not available — skipping E2E tests");
    }
  });

  afterAll(async () => {
    if (dbAvailable) {
      try {
        await prisma.user.deleteMany({});
        await prisma.$disconnect();
      } catch {
        // Ignore cleanup errors
      }
    }
  });

  describe("POST /api/v1/auth/signup", () => {
    it("should register a new user", async () => {
      if (!dbAvailable) return;
      const res = await request(app).post("/api/v1/auth/signup").send({
        name: "Test User",
        username: "testuser123",
        email: "testauth@example.com",
        password: "Password@123",
        phone: "1234567890",
        role: "customer",
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.newUser).toHaveProperty("email", "testauth@example.com");
      expect(res.body.data.newUser).toHaveProperty("username", "testuser123");

      const user = await prisma.user.findUnique({ where: { email: "testauth@example.com" } });
      if (user) console.log("User password hash:", user.password);
    });

    it("should not allow duplicate email", async () => {
      if (!dbAvailable) return;
      const res = await request(app).post("/api/v1/auth/signup").send({
        name: "Test User 2",
        username: "testuser456",
        email: "testauth@example.com",
        password: "Password@123",
        phone: "0987654321",
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /api/v1/auth/login", () => {
    it("should prevent login before verification", async () => {
      if (!dbAvailable) return;
      const res = await request(app).post("/api/v1/auth/login").send({
        email: "testauth@example.com",
        password: "Password@123",
      });

      expect(res.status).toBe(401);
      expect(res.body.message).toContain("Invalid email or password");
    });

    it("should login successfully after manual verification", async () => {
      if (!dbAvailable) return;

      await prisma.user.update({
        where: { email: "testauth@example.com" },
        data: { isVerified: true },
      });

      const res = await request(app).post("/api/v1/auth/login").send({
        email: "testauth@example.com",
        password: "Password@123",
      });

      console.log("Login response:", res.body);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("accessToken");
      expect(res.body.data).toHaveProperty("refreshToken");

      accessToken = res.body.data.accessToken;
      refreshToken = res.body.data.refreshToken;
    });
  });

  describe("GET /api/v1/user/me", () => {
    it("should return user profile with valid token", async () => {
      if (!dbAvailable) return;
      const res = await request(app)
        .get("/api/v1/user/me")
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user).toHaveProperty("email", "testauth@example.com");
    });

    it("should reject without token", async () => {
      if (!dbAvailable) return;
      const res = await request(app).get("/api/v1/user/me");

      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/v1/auth/refresh-token", () => {
    it("should refresh access token", async () => {
      if (!dbAvailable) return;
      const res = await request(app)
        .post("/api/v1/auth/refresh-token")
        .set("Cookie", [`refreshToken=${refreshToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty("accessToken");

      accessToken = res.body.data.accessToken;
    });
  });

  describe("POST /api/v1/auth/logout", () => {
    it("should logout and clear cookies", async () => {
      if (!dbAvailable) return;
      const res = await request(app)
        .post("/api/v1/auth/logout")
        .set("Authorization", `Bearer ${accessToken}`)
        .set("Cookie", [`refreshToken=${refreshToken}`])
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.message).toContain("Logged out");
    });
  });
});
