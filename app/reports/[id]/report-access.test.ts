import { beforeEach, expect, jest, test } from "@jest/globals";
import { renderToReadableStream } from "react-dom/server";
import EditReport from "@/app/components/reports/EditReport";
import ReportDisplay from "@/app/components/reports/ReportDisplay";
import { getSessionPromise } from "@/lib/check-user-auth";
import { getFullReport } from "@/lib/get-full-report";
import type { AuthSession, FullReport } from "@/lib/local-types";
import EditPage from "./edit/page";

jest.mock("@/lib/check-user-auth", () => ({ getSessionPromise: jest.fn() }));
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

beforeEach(() => {
  jest.clearAllMocks();
});

async function renderReport(viewer: AuthSession | null, status: FullReport["status"] = "pending") {
  const data = { ...report, status };
  jest.mocked(getFullReport).mockResolvedValue({ ok: true, data });
  jest.mocked(getSessionPromise).mockResolvedValue(viewer);

  const display = await ReportDisplay({ id: "1", sessionPromise: Promise.resolve(viewer) });
  const editPage = await EditPage({ params: Promise.resolve({ id: "1" }) });

  // Wait for the async ReportEditor inside Suspense, not just the loading fallback.
  async function html(element: React.ReactElement) {
    const stream = await renderToReadableStream(element);
    await stream.allReady;
    return new Response(stream).text();
  }

  return { display: await html(display), edit: await html(editPage) };
}

test.each([
  { viewer: null, description: "an unauthenticated visitor" },
  { viewer: session("other"), description: "another regular user" },
])("hides the submitter and edit form from $description", async ({ viewer }) => {
  const { display, edit } = await renderReport(viewer);
  expect(display).not.toContain(report.user.email);
  expect(display).not.toContain("/reports/1/edit");
  expect(edit).not.toContain(report.user.email);
  expect(edit).toContain(viewer ? "Not authorized" : "must be logged in");
  expect(EditReport).not.toHaveBeenCalled();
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
