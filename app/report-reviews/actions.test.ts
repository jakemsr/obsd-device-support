import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

const mockGetUserId = jest.fn<() => Promise<string | null>>();
const mockReviewCreate = jest.fn<(args: unknown) => Promise<object>>();
const mockRefresh = jest.fn();

jest.mock("@/lib/check-user-auth", () => ({ getUserId: mockGetUserId }));
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: { report_reviews: { create: mockReviewCreate } },
}));
jest.mock("next/cache", () => ({ refresh: mockRefresh }));

let submitReview: typeof import("./actions").submitReview;

beforeAll(async () => {
  ({ submitReview } = await import("./actions"));
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUserId.mockResolvedValue("user-123");
  mockReviewCreate.mockResolvedValue({});
});

function validFormData() {
  const formData = new FormData();
  formData.set("reportId", "123");
  formData.set("userId", "user-123");
  formData.set("note", "Review notes");
  return formData;
}

describe("submitReview validation", () => {
  test("creates a review with validated fields", async () => {
    expect(await submitReview(validFormData())).toEqual({
      ok: true,
      data: "Review successfully saved",
    });
    expect(mockReviewCreate).toHaveBeenCalledWith({
      data: {
        report_id: BigInt(123),
        reviewer_id: "user-123",
        notes: "Review notes",
      },
    });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["reportId", null],
    ["reportId", "1abc"],
    ["note", null],
    ["note", "   "],
  ])("rejects invalid %s before creating a review", async (field, value) => {
    const formData = validFormData();
    if (value === null) formData.delete(field);
    else formData.set(field, value);

    expect((await submitReview(formData)).ok).toBe(false);
    expect(mockReviewCreate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each(["reportId", "userId", "note"])("rejects a file in %s", async (field) => {
    const formData = validFormData();
    formData.set(field, new Blob(["input"]), "input.txt");

    expect((await submitReview(formData)).ok).toBe(false);
    expect(mockReviewCreate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("denies mismatched users before validating", async () => {
    mockGetUserId.mockResolvedValue("another-user");
    const formData = validFormData();
    formData.delete("reportId");

    expect(await submitReview(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockReviewCreate).not.toHaveBeenCalled();
  });
});
