import { describe, it, expect, vi, beforeEach } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  usageHistory: { findMany: vi.fn(), update: vi.fn() },
}));

vi.mock("../src/utils/db", () => ({ default: mockPrisma }));

import { generateMonthlySettlement, confirmSettlement } from "../src/services/settlement";

beforeEach(() => vi.clearAllMocks());

function makeRecord(checkIn: string, checkOut: string, overrides?: Record<string, unknown>) {
  return {
    id: "u1",
    employeeId: "e1",
    actuallyUsed: true,
    settled: false,
    allocation: {
      checkInDate: new Date(checkIn),
      checkOutDate: new Date(checkOut),
      resort: { name: "Test Resort" },
    },
    employee: { name: "Kim", employeeNumber: "E001", department: "Dev" },
    ...overrides,
  };
}

describe("nights calculation", () => {
  it("2026-04-10 to 2026-04-12 = 2 nights", async () => {
    mockPrisma.usageHistory.findMany.mockResolvedValue([makeRecord("2026-04-10", "2026-04-12")]);
    const [item] = await generateMonthlySettlement(2026, 4);
    expect(item.nights).toBe(2);
  });

  it("single night minimum when same day", async () => {
    mockPrisma.usageHistory.findMany.mockResolvedValue([makeRecord("2026-04-10", "2026-04-10")]);
    const [item] = await generateMonthlySettlement(2026, 4);
    expect(item.nights).toBe(1);
  });
});

describe("subsidy calculation", () => {
  it("2 nights * 100,000 = 200,000", async () => {
    mockPrisma.usageHistory.findMany.mockResolvedValue([makeRecord("2026-04-10", "2026-04-12")]);
    const [item] = await generateMonthlySettlement(2026, 4);
    expect(item.subsidyAmount).toBe(200_000);
  });
});

describe("confirmSettlement", () => {
  it("marks records as settled", async () => {
    const record = {
      id: "u1",
      settled: false,
      allocation: { checkInDate: new Date("2026-04-10"), checkOutDate: new Date("2026-04-11") },
    };
    mockPrisma.usageHistory.findMany.mockResolvedValue([record]);
    mockPrisma.usageHistory.update.mockResolvedValue({});

    const result = await confirmSettlement(["u1"]);
    expect(result.settledCount).toBe(1);
    expect(mockPrisma.usageHistory.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "u1" }, data: expect.objectContaining({ settled: true }) }),
    );
  });
});
