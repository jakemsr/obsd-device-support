import { beforeEach, expect, jest, test } from "@jest/globals";
import { renderToReadableStream } from "react-dom/server";
import EditReport from "@/app/components/reports/EditReport";
import ReportPage from "./page";
import ReviewPage from "@/app/report-reviews/edit/[id]/page";
import ReviewsPage from "@/app/report-reviews/page";
import EditReview from "@/app/components/report-reviews/EditReview";
import { getCurrentUser, getSessionPromise } from "@/lib/check-user-auth";
import { getFullReport } from "@/lib/get-full-report";
import type { AuthSession, FullReport } from "@/lib/local-types";
import EditPage from "./edit/page";

jest.mock("@/lib/check-user-auth", () => ({ getSessionPromise: jest.fn(), getCurrentUser: jest.fn() }));
const mockReviews = jest.fn<(args: unknown) => Promise<object[]>>();
const mockReview = jest.fn<(args: unknown) => Promise<object | null>>();
const mockHistory = jest.fn<() => Promise<object[]>>();
jest.mock("@/lib/prisma", () => ({
  report_reviews: {
    findMany: (args: unknown) => mockReviews(args),
    findUnique: (args: unknown) => mockReview(args),
  },
}));
jest.mock("@/app/report-reviews/verification-data", () => ({
  reviewVerifications: () => mockHistory(),
}));
jest.mock("@/app/components/report-reviews/EditReview", () => jest.fn(() => null));
jest.mock("@/app/components/report-reviews/StartReviewButton", () => () => null);
jest.mock("@/app/components/report-reviews/ReviewVerifications", () => () => "Saved checks");
jest.mock("@/lib/get-full-report", () => ({ getFullReport: jest.fn() }));
jest.mock("@/app/components/reports/ShowReportDevices", () => () => null);
jest.mock("@/app/components/reports/SourceDisplay", () => () => null);
jest.mock("@/app/components/reports/EditReport", () => jest.fn(() => null));

const report: FullReport = {
  id: BigInt(1),
  user_id: "owner",
  user: { email: "submitter@example.com" },
  status: "pending",
  created_at: new Date(),
  updated_at: new Date(),
  withdrawn_at: null,
  withdrawn_note: null,
  reason: "",
  sources: [],
  reported_devices: [],
};

function session(id: string, role: "user" | "editor" = "user") {
  return { user: { id, role } } as AuthSession;
}

const review = {
  id: BigInt(2), report_id: report.id, reviewer_id: "editor",
  reviewer: { email: "reviewer@example.com" }, notes: "Review notes",
  created_at: new Date(), completed_at: null, report: { status: "under_review" },
};

beforeEach(() => {
  jest.clearAllMocks();
  mockReviews.mockResolvedValue([review]);
  mockHistory.mockResolvedValue([{ id: BigInt(3) }]);
  mockReview.mockResolvedValue(null);
});

async function html(element: React.ReactElement) {
  const stream = await renderToReadableStream(element);
  await stream.allReady;
  return new Response(stream).text();
}

async function renderReport(viewer: AuthSession | null, status: FullReport["status"] = "pending") {
  const data = { ...report, status };
  jest.mocked(getFullReport).mockResolvedValue({ ok: true, data });
  jest.mocked(getSessionPromise).mockResolvedValue(viewer);

  const display = await ReportPage({ params: Promise.resolve({ id: "1" }) });
  const editPage = await EditPage({ params: Promise.resolve({ id: "1" }) });

  return { display: await html(display), edit: await html(editPage) };
}

test.each([
  { viewer: null, description: "an unauthenticated visitor" },
  { viewer: session("other"), description: "another regular user" },
])("hides the submitter and edit form from $description", async ({ viewer }) => {
  const { display, edit } = await renderReport(viewer);
  expect(display).not.toContain(report.user.email);
  expect(display).not.toContain(review.reviewer.email);
  expect(display).not.toContain(review.notes);
  expect(display).not.toContain("Saved checks");
  expect(mockReviews).not.toHaveBeenCalled();
  expect(mockHistory).not.toHaveBeenCalled();
  expect(display).not.toContain("/reports/1/edit");
  expect(edit).not.toContain(report.user.email);
  expect(edit).toContain(viewer ? "Not authorized" : "must be logged in");
  expect(EditReport).not.toHaveBeenCalled();
});

test.each([session("owner"), session("editor", "editor")])(
  "report owners and editors can see reviews and verification history",
  async viewer => {
    const { display } = await renderReport(viewer);
    expect(display).toContain(review.reviewer.email);
    expect(display).toContain(review.notes);
    expect(display).toContain("Saved checks");
    expect(mockReviews).toHaveBeenCalledWith(expect.objectContaining({
      where: { report_id: report.id },
    }));
  },
);

async function renderReviewEditor(viewer: AuthSession | null, id = "2") {
  jest.mocked(getSessionPromise).mockResolvedValue(viewer);
  jest.mocked(getFullReport).mockResolvedValue({ ok: true, data: report });
  return html(await ReviewPage({ params: Promise.resolve({ id }) }));
}

test.each(["abc", "2x", "-1"])("invalid review ID %s skips the database lookup", async id => {
  expect(await renderReviewEditor(session("editor", "editor"), id)).toContain("Review unavailable");
  expect(mockReview).not.toHaveBeenCalled();
  expect(EditReview).not.toHaveBeenCalled();
});

test("a completed review cannot be reopened by its assigned editor", async () => {
  const completed = { ...review, completed_at: new Date() };
  mockReview.mockImplementationOnce(async args => {
    const { where } = args as { where: { completed_at?: null } };
    return where.completed_at === null ? null : completed;
  });
  expect(await renderReviewEditor(session("editor", "editor"))).toContain("Review unavailable");
  expect(mockHistory).not.toHaveBeenCalled();
  expect(EditReview).not.toHaveBeenCalled();
});

test.each([null, session("owner")])("non-editors cannot load the review editor", async viewer => {
  expect(await renderReviewEditor(viewer)).toContain("Not authorized");
  expect(mockReview).not.toHaveBeenCalled();
  expect(mockHistory).not.toHaveBeenCalled();
  expect(EditReview).not.toHaveBeenCalled();
});

test("the edit route requires an open review assigned to the signed-in editor", async () => {
  expect(await renderReviewEditor(session("different", "editor"))).toContain("Review unavailable");
  expect(mockReview.mock.calls[0][0]).toMatchObject({
    where: { id: review.id, reviewer_id: "different", completed_at: null },
  });
  expect(mockReviews).not.toHaveBeenCalled();
  expect(mockHistory).not.toHaveBeenCalled();
  expect(EditReview).not.toHaveBeenCalled();
});

test("the assigned editor gets the form without duplicating notes or verification history", async () => {
  mockReview.mockResolvedValue(review);
  const page = await renderReviewEditor(session("editor", "editor"));
  expect(EditReview).toHaveBeenCalled();
  expect(mockHistory).toHaveBeenCalledTimes(1);
  expect(page).not.toContain(review.notes);
  expect(page).not.toContain("Saved checks");
});

test("the reviews list does not fetch reviews for anonymous visitors", async () => {
  jest.mocked(getCurrentUser).mockResolvedValue(null);
  expect(await html(await ReviewsPage())).toContain("logged in");
  expect(mockReviews).not.toHaveBeenCalled();
});

test.each([
  { viewer: session("owner"), where: { report: { user_id: "owner" } } },
  { viewer: session("editor", "editor"), where: {} },
])("the reviews list scopes results by role", async ({ viewer, where }) => {
  jest.mocked(getCurrentUser).mockResolvedValue(viewer.user);
  mockReviews.mockResolvedValue([]);
  await ReviewsPage();
  expect(mockReviews.mock.calls[0][0]).toMatchObject({ where });
});

test("an editor can see another user's email but cannot edit their report", async () => {
  const { display, edit } = await renderReport(session("editor", "editor"));
  expect(display).toContain(report.user.email);
  expect(display).not.toContain("/reports/1/edit");
  expect(edit).toContain("Not authorized");
  expect(EditReport).not.toHaveBeenCalled();
});

test.each(["under_review", "resolved", "rejected", "withdrawn"] as const)(
  "the owner can view a %s report but cannot edit it",
  async status => {
    const { display, edit } = await renderReport(session("owner"), status);
    expect(display).toContain(report.user.email);
    expect(display).not.toContain("/reports/1/edit");
    expect(edit).toContain("Cannot edit a report");
    expect(EditReport).not.toHaveBeenCalled();
  },
);

test("the owner of a pending report sees the edit link and receives the form", async () => {
  const { display } = await renderReport(session("owner"));
  expect(display).toContain(report.user.email);
  expect(display).toContain("/reports/1/edit");
  expect(jest.mocked(EditReport).mock.calls[0][0]).toEqual({ report });
});
