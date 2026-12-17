import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

const mockUser = jest.fn<() => Promise<{ id: string; role: string }>>();
const mockTransition = jest.fn<(args: unknown) => Promise<object>>();
const mockReviewCreate = jest.fn<(args: unknown) => Promise<object>>();
const mockRefresh = jest.fn();

jest.mock("@/lib/check-user-auth", () => ({ getCurrentUser: mockUser }));
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: {
    $transaction: (callback: (tx: object) => Promise<void>) => callback({
      reports: { updateMany: mockTransition, update: mockReviewCreate },
    }),
  },
}));
jest.mock("next/cache", () => ({ refresh: mockRefresh }));

let submitReview: typeof import("./actions").submitReview;

beforeAll(async () => {
  ({ submitReview } = await import("./actions"));
});

beforeEach(() => {
  jest.clearAllMocks();
  mockUser.mockResolvedValue({ id: "user-123", role: "editor" });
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
    expect(mockTransition).toHaveBeenCalledWith({
      where: { id: BigInt(123), status: "pending", user_id: { not: "user-123" } },
      data: { status: "under_review" },
    });
    expect(mockReviewCreate).toHaveBeenCalledWith({
      where: {
        id: BigInt(123),
        user_id: { not: "user-123" },
        reportReviews: { none: { reviewer_id: "user-123" } },
      },
      data: { reportReviews: { create: { reviewer_id: "user-123", notes: "Review notes" } } },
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

  test("non-editors cannot start a review or change the status", async () => {
    mockUser.mockResolvedValue({ id: "user-123", role: "user" });
    expect((await submitReview(validFormData())).ok).toBe(false);
    expect(mockTransition).not.toHaveBeenCalled();
    expect(mockReviewCreate).not.toHaveBeenCalled();
  });

  test("denies mismatched users before validating", async () => {
    mockUser.mockResolvedValue({ id: "another-user", role: "editor" });
    const formData = validFormData();
    formData.delete("reportId");

    expect(await submitReview(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockReviewCreate).not.toHaveBeenCalled();
  });
});
