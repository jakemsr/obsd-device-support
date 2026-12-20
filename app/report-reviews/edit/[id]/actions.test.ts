import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

const mockGetCurrentUser = jest.fn<() => Promise<{ role: string; id: string } | null>>();
const mockReviewUpdate = jest.fn<(args: unknown) => Promise<object>>();
const mockRefresh = jest.fn();
const mockRedirect = jest.fn<(url: string, type: string) => never>(() => {
  throw new Error("NEXT_REDIRECT");
});

jest.mock("@/lib/check-user-auth", () => ({ getCurrentUser: mockGetCurrentUser }));
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: { report_reviews: { update: mockReviewUpdate } },
}));
jest.mock("next/cache", () => ({ refresh: mockRefresh }));
jest.mock("next/navigation", () => ({ redirect: mockRedirect, RedirectType: { replace: "replace" } }));

let updateReview: typeof import("./actions").updateReview;

beforeAll(async () => {
  ({ updateReview } = await import("./actions"));
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetCurrentUser.mockResolvedValue({ id: "editor-id", role: "editor" });
  mockReviewUpdate.mockResolvedValue({ id: BigInt(123), report_id: BigInt(42), completed_at: null });
});

function validFormData() {
  const formData = new FormData();
  formData.set("reviewId", "123");
  formData.set("notes", "Review notes");
  formData.set("reportStatus", "resolved");
  return formData;
}

describe("updateReview validation", () => {
  test("updates a review and treats an unchecked completed box as false", async () => {
    expect(await updateReview(validFormData())).toEqual({
      ok: true,
      data: "Successfully updated review",
    });
    expect(mockReviewUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(123), reviewer_id: "editor-id", completed_at: null },
      select: { id: true, report_id: true, completed_at: true },
      data: {
        notes: "Review notes",
        completed_at: null,
        report: { update: { status: "resolved" } },
      },
    });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  test("a pending status on a saved review becomes under review", async () => {
    const form = validFormData();
    form.set("reportStatus", "pending");
    expect((await updateReview(form)).ok).toBe(true);
    expect(mockReviewUpdate.mock.calls[0][0]).toMatchObject({
      data: { report: { update: { status: "under_review" } } },
    });
  });

  test("redirects a completed review to its saved report without refreshing the editor", async () => {
    const formData = validFormData();
    formData.set("completed", "on");
    mockReviewUpdate.mockResolvedValueOnce({ id: BigInt(123), report_id: BigInt(42), completed_at: new Date() });

    await expect(updateReview(formData)).rejects.toThrow("NEXT_REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith("/reports/42?completedReview=123", "replace");
    expect(mockRefresh).not.toHaveBeenCalled();
    expect(mockReviewUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(123), reviewer_id: "editor-id", completed_at: null },
      select: { id: true, report_id: true, completed_at: true },
      data: {
        notes: "Review notes",
        completed_at: expect.any(Date),
        report: { update: { status: "resolved" } },
      },
    });
  });

  test("failed completion does not redirect", async () => {
    const form = validFormData();
    form.set("completed", "on");
    mockReviewUpdate.mockRejectedValueOnce(new Error("Save failed"));
    expect((await updateReview(form)).ok).toBe(false);
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each([
    ["reviewId", null],
    ["reviewId", "1abc"],
    ["notes", null],
    ["notes", ""],
    ["notes", "  "],
    ["reportStatus", null],
    ["reportStatus", "invalid"],
  ])("rejects invalid %s before updating", async (field, value) => {
    const formData = validFormData();
    if (value === null) formData.delete(field);
    else formData.set(field, value);

    expect((await updateReview(formData)).ok).toBe(false);
    expect(mockReviewUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each(["reviewId", "notes", "completed", "reportStatus"])("rejects a file in %s", async (field) => {
    const formData = validFormData();
    formData.set(field, new Blob(["input"]), "input.txt");

    expect((await updateReview(formData)).ok).toBe(false);
    expect(mockReviewUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("denies non-editors before validating", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "editor-id", role: "user" });
    const formData = validFormData();
    formData.delete("reviewId");

    expect(await updateReview(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockReviewUpdate).not.toHaveBeenCalled();
  });
});
