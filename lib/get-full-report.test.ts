import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { getFullReport } from "./get-full-report";
import prisma from "@/lib/prisma";

// Next.js supplies this build-time marker outside Jest.
jest.mock("server-only", () => ({}), { virtual: true });

jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: { reports: { findUnique: jest.fn() } },
}));

const findUnique = jest.mocked(prisma.reports.findUnique);

beforeEach(() => {
  findUnique.mockReset();
});

describe("getFullReport", () => {
  test("selects and returns only the report user's email", async () => {
    const report = {
      id: BigInt(1),
      created_at: new Date(),
      updated_at: new Date(),
      user_id: "reporter",
      status: "pending" as const,
      withdrawn_at: null,
      withdrawn_note: null,
      reason: "",
      user: { email: "reporter@example.com" },
    };
    findUnique.mockResolvedValueOnce(report);

    await expect(getFullReport("1")).resolves.toEqual({
      ok: true,
      data: report,
    });
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: BigInt(1) },
      include: expect.objectContaining({
        user: { select: { email: true } },
      }),
    }));
  });

  test("returns null when the report does not exist", async () => {
    findUnique.mockResolvedValueOnce(null);

    await expect(getFullReport("1")).resolves.toEqual({
      ok: true,
      data: null,
    });
  });

  test("returns a generic error when the query fails", async () => {
    findUnique.mockRejectedValueOnce(new Error("Database unavailable"));

    await expect(getFullReport("1")).resolves.toEqual({
      ok: false,
      error: "Error fetching report",
    });
  });
});
