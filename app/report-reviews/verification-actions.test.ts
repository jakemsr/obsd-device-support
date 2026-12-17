import { beforeAll, beforeEach, expect, jest, test } from "@jest/globals";

const mockTransition = jest.fn<(args: unknown) => object>();
const mockUser = jest.fn<() => object>();
const mockClaim = jest.fn<(args: unknown) => object>();
const mockRead = jest.fn<() => object>();
const mockCreate = jest.fn<(args: unknown) => object>();
const mockUpdate = jest.fn<(args: unknown) => object>();
const mockSearch = jest.fn<() => object>();
const mockAssess = jest.fn<(...args: unknown[]) => object>();

jest.mock("@/lib/check-user-auth", () => ({ getCurrentUser: mockUser }));
jest.mock("@/lib/prisma", () => ({
  reports: { updateMany: mockTransition },
  reported_other_device_names: {
    findFirst: mockClaim,
  },
  reported_name_verifications: { create: mockCreate, findFirst: mockRead, update: mockUpdate },
}));
jest.mock("@/lib/device-name-verification", () => ({
  ...jest.requireActual<typeof import("@/lib/device-name-verification")>("@/lib/device-name-verification"),
  fetchBraveContext: mockSearch,
  verifyDeviceName: mockAssess,
}));

let actions: typeof import("./verification-actions");
beforeAll(async () => { actions = await import("./verification-actions"); });

const source = { source_id: 1, url: "https://example.org", snippets: ["Adapter 1234:5678"] };
const saved = { id: BigInt(2), sources: [{ ...source, assessment: null, explanation: null }] };
const assessment = { source_id: 1, assessment: "supports", explanation: "Exact match" };
const id = BigInt(1);

beforeEach(() => {
  jest.clearAllMocks();
  mockTransition.mockReturnValue({ count: 1 });
  mockUser.mockReturnValue({ role: "editor", id: "editor" });
  mockClaim.mockReturnValue({
    vendor_name: "Example", product_name: "Adapter",
    reported_device: { bus: "USB", vendor_id: "1234", product_id: "5678" },
  });
  mockSearch.mockReturnValue({ grounding: { generic: [source] } });
  mockRead.mockReturnValue(saved);
  mockCreate.mockReturnValue(saved);
  mockAssess.mockReturnValue({ evidence: [assessment] });
  mockUpdate.mockReturnValue({ ...saved, sources: [{ ...source, ...assessment }] });
});

test("allow open reviews while excluding self-reviews and completed reviews", async () => {
  await actions.searchName(id);
  expect(mockClaim.mock.calls[0][0]).toMatchObject({
    where: { reported_device: { report: {
      user_id: { not: "editor" },
      reportReviews: { none: { reviewer_id: "editor", completed_at: { not: null } } },
    } } },
  });
});

test("transitions only the eligible pending report before reading IDs and calling Brave", async () => {
  await actions.searchName(id);
  expect(mockTransition.mock.calls[0][0]).toMatchObject({
    where: {
      user_id: { not: "editor" },
      status: "pending",
      reported_devices: { some: {
        report_element_status: "current",
        reported_other_device_names: { some: { id, report_element_status: "current" } },
      } },
    },
    data: { status: "under_review" },
  });
  expect(mockTransition.mock.invocationCallOrder[0]).toBeLessThan(mockClaim.mock.invocationCallOrder[0]);
  expect(mockClaim.mock.invocationCallOrder[0]).toBeLessThan(mockSearch.mock.invocationCallOrder[0]);
});

test("search saves snippets without asking OpenAI", async () => {
  expect(await actions.searchName(id)).toMatchObject({ data: { verdict: null } });
  expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({
    data: {
      reported_other_name_id: id,
      search_query: expect.stringContaining("USB 1234 5678 Example Adapter"),
      sources: { create: [source] },
    },
  }));
  expect(mockAssess).not.toHaveBeenCalled();
});

test("search saves only the first five sources in Brave ranking order", async () => {
  const generic = Array.from({ length: 7 }, (_, index) => ({
    url: `https://example.org/${index}`, snippets: ["sample"],
  }));
  mockSearch.mockReturnValue({ grounding: { generic } });
  await actions.searchName(id);
  expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.objectContaining({
      sources: { create: generic.slice(0, 5).map((item, index) => ({ ...item, source_id: index + 1 })) },
    }),
  }));
});

test("assessment uses saved evidence and updates the same verification", async () => {
  expect(await actions.assessName(id, saved.id)).toMatchObject({ data: { verdict: "confirmed" } });
  expect(mockSearch).not.toHaveBeenCalled();
  expect(mockAssess).toHaveBeenCalledWith("1234", "5678", "Example Adapter", [source], "USB");
  expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
    where: { id: saved.id, model: null },
    data: expect.objectContaining({ sources: { update: [{
      where: { verification_id_source_id: { verification_id: saved.id, source_id: 1 } },
      data: { assessment: "supports", explanation: "Exact match" },
    }] } }),
  }));
});

test("empty searches cannot be assessed", async () => {
  mockRead.mockReturnValue({ ...saved, sources: [] });
  expect(await actions.assessName(id, saved.id)).toHaveProperty("error");
  expect(mockAssess).not.toHaveBeenCalled();
});

test.each(["request", "save"])("logs an assessment %s failure on the server", async stage => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  const failure = new Error("provider or database details");
  const target = stage === "request" ? mockAssess : mockUpdate;
  target.mockImplementationOnce(() => { throw failure; });
  try {
    expect(await actions.assessName(id, saved.id)).toEqual({
      error: `Could not ${stage} the OpenAI assessment. Your Brave snippets are still available.`,
    });
    expect(log).toHaveBeenCalledWith(
      `[assessName] Failed to ${stage} the OpenAI assessment for name 1, verification 2`, failure
    );
    if (stage === "request") expect(mockUpdate).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});

test("invalid source references leave evidence unchanged", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  mockAssess.mockReturnValue({ evidence: [{ ...assessment, source_id: 2 }] });
  try {
    expect(await actions.assessName(id, saved.id)).toHaveProperty("error");
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Source mismatch"), {
      expected: [1], received: [2],
    });
    expect(mockUpdate).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});

test("non-editors cannot use either provider", async () => {
  mockUser.mockReturnValue({ role: "user" });
  expect(await actions.searchName(id)).toHaveProperty("error");
  expect(mockTransition).not.toHaveBeenCalled();
  expect(await actions.assessName(id, saved.id)).toHaveProperty("error");
  expect(mockSearch).not.toHaveBeenCalled();
  expect(mockAssess).not.toHaveBeenCalled();
});
