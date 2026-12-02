import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

const mockGetCurrentUser = jest.fn<() => Promise<{ role: string } | null>>();
const mockDeviceUpdate = jest.fn<(args: unknown) => Promise<object>>();
const mockIssueUpsert = jest.fn<(args: unknown) => Promise<object>>();
const mockIssueDelete = jest.fn<(args: unknown) => Promise<object>>();
const mockNameUpsert = jest.fn<(args: unknown) => Promise<object>>();
const mockNameDelete = jest.fn<(args: unknown) => Promise<object>>();
type TransactionClient = {
  devices: { update: typeof mockDeviceUpdate };
  issues: { upsert: typeof mockIssueUpsert; delete: typeof mockIssueDelete };
  other_device_names: { upsert: typeof mockNameUpsert; delete: typeof mockNameDelete };
};
const mockTransaction = jest.fn<
  (callback: (tx: TransactionClient) => Promise<unknown>) => Promise<unknown>
>();
const mockRefresh = jest.fn();

jest.mock("@/lib/check-user-auth", () => ({ getCurrentUser: mockGetCurrentUser }));
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: {
    $transaction: mockTransaction,
    devices: { update: mockDeviceUpdate },
    issues: { upsert: mockIssueUpsert, delete: mockIssueDelete },
    other_device_names: { upsert: mockNameUpsert, delete: mockNameDelete },
  },
}));
jest.mock("next/cache", () => ({ refresh: mockRefresh }));

let updateDevice: typeof import("./actions").updateDevice;

beforeAll(async () => {
  ({ updateDevice } = await import("./actions"));
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetCurrentUser.mockResolvedValue({ role: "editor" });
  for (const mock of [mockDeviceUpdate, mockIssueUpsert, mockIssueDelete, mockNameUpsert, mockNameDelete]) {
    mock.mockResolvedValue({});
  }
  mockTransaction.mockImplementation(callback => callback({
    devices: { update: mockDeviceUpdate },
    issues: { upsert: mockIssueUpsert, delete: mockIssueDelete },
    other_device_names: { upsert: mockNameUpsert, delete: mockNameDelete },
  }));
});

function validForm() {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    device_id: "1",
    support_status: "supported",
    driver_id: "0",
    issues_count: "1",
    issue_id_0: "2",
    issue_text_0: "",
    added_issues_count: "1",
    added_issue_text_0: "New issue",
    other_device_names_count: "1",
    other_device_name_id_0: "3",
    other_device_name_vendor_text_0: "",
    other_device_name_product_text_0: "",
    added_other_device_name_count: "1",
    added_other_device_name_vendor_0: "",
    added_other_device_name_product_0: "New name",
  })) form.set(key, value);
  return form;
}

describe("updateDevice validation", () => {
  test("accepts valid fields, including empty text for deletion and partial names", async () => {
    expect(await updateDevice(validForm())).toEqual({ ok: true, data: "Device updated successfully" });
    expect(mockDeviceUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(1) },
      data: { support_status: "supported", driver_id: null },
    });
    expect(mockIssueDelete).toHaveBeenCalledWith({ where: { id: BigInt(2) } });
    expect(mockIssueUpsert).toHaveBeenCalledWith(expect.objectContaining({
      create: { description: "New issue", dev_id: BigInt(1) },
    }));
    expect(mockNameDelete).toHaveBeenCalledWith({ where: { id: BigInt(3) } });
    expect(mockNameUpsert).toHaveBeenCalledWith(expect.objectContaining({
      create: { vendor_name: "", device_name: "New name", device_id: BigInt(1) },
    }));
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test("returns an error and does not refresh when the transaction fails", async () => {
    mockTransaction.mockRejectedValue(new Error("transaction failed"));

    expect(await updateDevice(validForm())).toEqual({
      ok: false,
      error: "Error: transaction failed",
    });
    expect(mockDeviceUpdate).not.toHaveBeenCalled();
    expect(mockIssueUpsert).not.toHaveBeenCalled();
    expect(mockNameUpsert).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("accepts zero counts and ignores empty new entries", async () => {
    const form = validForm();
    form.set("issues_count", "0");
    form.set("other_device_names_count", "0");
    form.set("added_issue_text_0", "");
    form.set("added_other_device_name_product_0", "");
    form.set("driver_id", "4");

    expect((await updateDevice(form)).ok).toBe(true);
    expect(mockDeviceUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(1) },
      data: { support_status: "supported", driver_id: BigInt(4) },
    });
    expect(mockIssueUpsert).not.toHaveBeenCalled();
    expect(mockIssueDelete).not.toHaveBeenCalled();
    expect(mockNameUpsert).not.toHaveBeenCalled();
    expect(mockNameDelete).not.toHaveBeenCalled();
  });

  test("accepts an empty driver ID as no driver", async () => {
    const form = validForm();
    form.set("driver_id", "");

    expect((await updateDevice(form)).ok).toBe(true);
    expect(mockDeviceUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(1) },
      data: { support_status: "supported", driver_id: null },
    });
  });

  test.each([
    ["device_id", null],
    ["device_id", "not-a-number"],
    ["driver_id", null],
    ["driver_id", "invalid"],
    ["support_status", "invalid"],
    ["issues_count", "-1"],
    ["added_issues_count", "1.5"],
    ["other_device_names_count", "999999999999999999999"],
    ["added_other_device_name_count", "100"],
    ["issue_id_0", "invalid"],
    ["issue_text_0", null],
    ["added_issue_text_0", null],
    ["other_device_name_id_0", null],
    ["other_device_name_vendor_text_0", null],
    ["added_other_device_name_product_0", null],
  ])("rejects invalid %s before writing", async (field, value) => {
    const form = validForm();
    if (value === null) form.delete(field);
    else form.set(field, value);
    expect((await updateDevice(form)).ok).toBe(false);
    expect(mockDeviceUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each(["device_id", "issues_count", "issue_text_0", "added_other_device_name_vendor_0"])(
    "rejects a file in %s",
    async field => {
      const form = validForm();
      form.set(field, new Blob(["invalid"]), "input.txt");
      expect((await updateDevice(form)).ok).toBe(false);
      expect(mockDeviceUpdate).not.toHaveBeenCalled();
    },
  );

  test("denies non-editors before validating", async () => {
    mockGetCurrentUser.mockResolvedValue({ role: "user" });
    expect(await updateDevice(new FormData())).toEqual({ ok: false, error: "Access denied" });
    expect(mockDeviceUpdate).not.toHaveBeenCalled();
  });
});
