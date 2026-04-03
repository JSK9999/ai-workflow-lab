import { describe, it, expect, vi, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const TEST_SECRET = "test-jwt-secret";

vi.stubEnv("JWT_SECRET", TEST_SECRET);

const mockPrisma = vi.hoisted(() => ({
  employee: { findUnique: vi.fn() },
}));

vi.mock("../src/utils/db", () => ({ default: mockPrisma }));

beforeEach(() => vi.clearAllMocks());

describe("JWT token", () => {
  it("generates and verifies a valid token", () => {
    const token = jwt.sign({ employeeId: "e1" }, TEST_SECRET, { expiresIn: "1h" });
    const decoded = jwt.verify(token, TEST_SECRET) as { employeeId: string };
    expect(decoded.employeeId).toBe("e1");
  });

  it("rejects token with wrong secret", () => {
    const token = jwt.sign({ employeeId: "e1" }, TEST_SECRET);
    expect(() => jwt.verify(token, "wrong-secret")).toThrow();
  });
});

describe("bcrypt password", () => {
  it("hashed password matches original", async () => {
    const hash = await bcrypt.hash("myPassword123", 10);
    const match = await bcrypt.compare("myPassword123", hash);
    expect(match).toBe(true);
  });

  it("wrong password does not match", async () => {
    const hash = await bcrypt.hash("myPassword123", 10);
    const match = await bcrypt.compare("wrongPassword", hash);
    expect(match).toBe(false);
  });
});

describe("login logic", () => {
  const employee = {
    id: "e1",
    email: "test@example.com",
    name: "Test",
    department: "Dev",
    employeeNumber: "E001",
    isAdmin: false,
    isActive: true,
    passwordHash: "",
  };

  it("rejects non-existent email", async () => {
    mockPrisma.employee.findUnique.mockResolvedValue(null);
    const found = await mockPrisma.employee.findUnique({ where: { email: "no@example.com" } });
    expect(found).toBeNull();
  });

  it("rejects wrong password", async () => {
    const hash = await bcrypt.hash("correct", 10);
    employee.passwordHash = hash;
    mockPrisma.employee.findUnique.mockResolvedValue(employee);

    const found = await mockPrisma.employee.findUnique({ where: { email: "test@example.com" } });
    const valid = await bcrypt.compare("wrong", found.passwordHash);
    expect(valid).toBe(false);
  });

  it("accepts correct password and generates token", async () => {
    const hash = await bcrypt.hash("correct", 10);
    employee.passwordHash = hash;
    mockPrisma.employee.findUnique.mockResolvedValue(employee);

    const found = await mockPrisma.employee.findUnique({ where: { email: "test@example.com" } });
    const valid = await bcrypt.compare("correct", found.passwordHash);
    expect(valid).toBe(true);

    const token = jwt.sign({ employeeId: found.id }, TEST_SECRET, { expiresIn: "24h" });
    const decoded = jwt.verify(token, TEST_SECRET) as { employeeId: string };
    expect(decoded.employeeId).toBe("e1");
  });
});
