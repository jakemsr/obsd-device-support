import { expect, jest, test } from "@jest/globals";

const mockFindMany = jest.fn<(args: unknown) => Promise<never[]>>();

jest.mock("@/lib/prisma", () => ({
  reported_name_verifications: { findMany: mockFindMany },
}));

test("verification history requires both the name and its device to be current", async () => {
  const { reviewVerifications } = await import("./verification-data");
  mockFindMany.mockResolvedValue([]);
  const reportId = BigInt(123);

  expect(await reviewVerifications(reportId)).toEqual([]);
  expect(mockFindMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      reported_name: {
        report_element_status: "current",
        reported_device: { report_id: reportId, report_element_status: "current" },
      },
    },
  }));
});
