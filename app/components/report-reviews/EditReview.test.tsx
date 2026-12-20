/** @jest-environment jsdom */
import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "sonner";
import { updateReview } from "@/app/report-reviews/edit/[id]/actions";
import EditReview from "./EditReview";
import ReviewCompletedToast from "./ReviewCompletedToast";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/app/report-reviews/edit/[id]/actions", () => ({ updateReview: jest.fn() }));
jest.mock("@/app/reports/[id]/actions", () => ({ getReportDevices: async () => [] }));
jest.mock("./ReviewVerifications", () => () => null);

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root;
let form: HTMLFormElement;

beforeEach(async () => {
  jest.clearAllMocks();
  const container = document.createElement("div");
  root = createRoot(container);
  await act(async () => {
    root.render(<EditReview
      review={{
        id: BigInt(2), report_id: BigInt(42), notes: "Review notes",
        completed_at: null, report: { status: "under_review" },
      }}
      checks={[]}
      verifications={[]}
    />);
  });
  form = container.querySelector("form")!;
});

afterEach(() => act(() => root.unmount()));

async function submit(completed: boolean) {
  await act(async () => {
    form.querySelector<HTMLInputElement>('[name="completed"]')!.checked = completed;
    form.requestSubmit();
  });
}

test("the destination shows the completion toast once and removes only its query parameter", async () => {
  window.history.replaceState(null, "", "/reports/42?completedReview=2&other=value#reviews");
  await act(async () => root.render(<ReviewCompletedToast reviewId="3" />));
  expect(toast.success).not.toHaveBeenCalled();
  await act(async () => root.render(<ReviewCompletedToast reviewId="2" />));
  expect(toast.success).toHaveBeenCalledWith("Successfully updated review");
  expect(window.location.href).toBe("http://localhost/reports/42?other=value#reviews");
  await act(async () => root.render(<ReviewCompletedToast key="remount" reviewId="2" />));
  expect(toast.success).toHaveBeenCalledTimes(1);
});

test("saving without completing keeps the editor on the form", async () => {
  jest.mocked(updateReview).mockResolvedValue({ ok: true, data: "Saved" });
  await submit(false);
  expect(toast.success).toHaveBeenCalledWith("Saved");
  expect(form.querySelector("button")!.disabled).toBe(false);
});

test("failed completion keeps the form available for retry", async () => {
  jest.mocked(updateReview).mockResolvedValue({ ok: false, error: "Save failed" });
  await submit(true);
  expect(toast.error).toHaveBeenCalledWith("Save failed");
  expect(toast.success).not.toHaveBeenCalled();
  expect(form.querySelector("button")!.disabled).toBe(false);
});
