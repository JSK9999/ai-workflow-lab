import { describe, it, expect, vi, beforeEach } from "vitest";

const mockTx = vi.hoisted(() => ({
  roomAllocation: { findUniqueOrThrow: vi.fn(), update: vi.fn() },
  reservation: { findMany: vi.fn(), update: vi.fn() },
  usageHistory: { count: vi.fn() },
  lotteryResult: { create: vi.fn() },
  waitlist: { create: vi.fn() },
}));

vi.mock("../src/utils/db", () => ({
  default: { $transaction: vi.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)) },
}));

import { runLottery } from "../src/services/lottery";

beforeEach(() => vi.clearAllMocks());

describe("priority calculation", () => {
  // priority is tested indirectly via runLottery's priorityReason string
  const setup = (usageCount: number, isFirstChoice: boolean) => {
    mockTx.roomAllocation.findUniqueOrThrow.mockResolvedValue({ id: "a1", status: "AVAILABLE" });
    const res = { id: "r1", allocationId: isFirstChoice ? "a1" : "other", secondChoiceId: isFirstChoice ? null : "a1", employeeId: "e1" };
    mockTx.reservation.findMany.mockImplementation(({ where }: any) =>
      where.allocationId ? (isFirstChoice ? [res] : []) : (!isFirstChoice ? [res] : []),
    );
    mockTx.usageHistory.count.mockResolvedValue(usageCount);
    mockTx.lotteryResult.create.mockResolvedValue({ id: "lr1" });
    mockTx.roomAllocation.update.mockResolvedValue({});
    mockTx.reservation.update.mockResolvedValue({});
  };

  it("no history + 1st choice = P1", async () => {
    setup(0, true);
    const result = await runLottery("a1");
    expect(mockTx.lotteryResult.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ priorityReason: expect.stringContaining("P1") }) }),
    );
  });

  it("no history + 2nd choice = P2", async () => {
    setup(0, false);
    await runLottery("a1");
    expect(mockTx.lotteryResult.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ priorityReason: expect.stringContaining("P2") }) }),
    );
  });

  it("has history + 1st choice = P3", async () => {
    setup(2, true);
    await runLottery("a1");
    expect(mockTx.lotteryResult.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ priorityReason: expect.stringContaining("P3") }) }),
    );
  });

  it("has history + 2nd choice = P4", async () => {
    setup(2, false);
    await runLottery("a1");
    expect(mockTx.lotteryResult.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ priorityReason: expect.stringContaining("P4") }) }),
    );
  });
});

describe("winner/loser status", () => {
  it("winner gets WON, losers get LOST", async () => {
    mockTx.roomAllocation.findUniqueOrThrow.mockResolvedValue({ id: "a1", status: "AVAILABLE" });
    mockTx.reservation.findMany.mockImplementation(({ where }: any) =>
      where.allocationId
        ? [{ id: "r1", allocationId: "a1", employeeId: "e1" }, { id: "r2", allocationId: "a1", employeeId: "e2" }]
        : [],
    );
    mockTx.usageHistory.count.mockResolvedValue(0);
    mockTx.lotteryResult.create.mockResolvedValue({ id: "lr1" });
    mockTx.roomAllocation.update.mockResolvedValue({});
    mockTx.reservation.update.mockResolvedValue({});
    mockTx.waitlist.create.mockResolvedValue({});

    await runLottery("a1");
    const calls = mockTx.reservation.update.mock.calls.map((c: any) => c[0].data.status);
    expect(calls).toContain("WON");
    expect(calls).toContain("LOST");
  });
});

describe("error cases", () => {
  it("throws when no pending reservations", async () => {
    mockTx.roomAllocation.findUniqueOrThrow.mockResolvedValue({ id: "a1", status: "AVAILABLE" });
    mockTx.reservation.findMany.mockResolvedValue([]);
    await expect(runLottery("a1")).rejects.toThrow("No pending reservations");
  });

  it("throws when allocation is not AVAILABLE", async () => {
    mockTx.roomAllocation.findUniqueOrThrow.mockResolvedValue({ id: "a1", status: "RESERVED" });
    await expect(runLottery("a1")).rejects.toThrow("not available for lottery");
  });
});
