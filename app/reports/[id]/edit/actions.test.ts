import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

const mockGetUserId = jest.fn<() => Promise<string | null>>();
const mockUpdate = jest.fn<(args: unknown) => Promise<object>>();
const mockSourceCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockSourceUpdate = jest.fn<(args: unknown) => Promise<object>>();
const mockDeviceCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockDeviceUpdate = jest.fn<(args: unknown) => Promise<object>>();
const mockIssueCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockIssueUpdate = jest.fn<(args: unknown) => Promise<object>>();
const mockIssuesUpdateMany = jest.fn<(args: unknown) => Promise<object>>();
const mockNameCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockNameUpdate = jest.fn<(args: unknown) => Promise<object>>();
const mockNamesUpdateMany = jest.fn<(args: unknown) => Promise<object>>();
const mockLock = jest.fn<(args: unknown) => Promise<{ count: number }>>();
type TransactionClient = {
  reports: { updateMany: typeof mockLock };
  report_sources: { create: typeof mockSourceCreate; update: typeof mockSourceUpdate };
  reported_devices: { create: typeof mockDeviceCreate; update: typeof mockDeviceUpdate };
  reported_issues: {
    create: typeof mockIssueCreate;
    update: typeof mockIssueUpdate;
    updateMany: typeof mockIssuesUpdateMany;
  };
  reported_other_device_names: {
    create: typeof mockNameCreate;
    update: typeof mockNameUpdate;
    updateMany: typeof mockNamesUpdateMany;
  };
};
const mockTransaction = jest.fn<
  (callback: (tx: TransactionClient) => Promise<unknown>) => Promise<unknown>
>();
const mockRefresh = jest.fn();

jest.mock("@/lib/check-user-auth", () => ({ getUserId: mockGetUserId }));
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: {
    $transaction: mockTransaction,
    reports: { update: mockUpdate },
    report_sources: { create: mockSourceCreate, update: mockSourceUpdate },
    reported_devices: { create: mockDeviceCreate, update: mockDeviceUpdate },
    reported_issues: { create: mockIssueCreate, update: mockIssueUpdate, updateMany: mockIssuesUpdateMany },
    reported_other_device_names: { create: mockNameCreate, update: mockNameUpdate, updateMany: mockNamesUpdateMany },
  },
}));
jest.mock("next/cache", () => ({ refresh: mockRefresh }));

let updateReportStatus: typeof import("./actions").updateReportStatus;
let updateReportSource: typeof import("./actions").updateReportSource;
let updateReportedDevice: typeof import("./actions").updateReportedDevice;
let updateReportedIssues: typeof import("./actions").updateReportedIssues;
let updateReportedOtherDeviceNames: typeof import("./actions").updateReportedOtherDeviceNames;

beforeAll(async () => {
  ({ updateReportStatus, updateReportSource, updateReportedDevice, updateReportedIssues,
    updateReportedOtherDeviceNames } = await import("./actions"));
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUserId.mockResolvedValue("user");
  mockUpdate.mockResolvedValue({});
  mockSourceCreate.mockResolvedValue({ id: BigInt(456) });
  mockSourceUpdate.mockResolvedValue({});
  mockDeviceCreate.mockResolvedValue({ id: BigInt(456) });
  mockDeviceUpdate.mockResolvedValue({});
  mockIssueCreate.mockResolvedValue({ id: BigInt(456) });
  mockIssueUpdate.mockResolvedValue({});
  mockIssuesUpdateMany.mockResolvedValue({});
  mockNameCreate.mockResolvedValue({ id: BigInt(456) });
  mockNameUpdate.mockResolvedValue({});
  mockNamesUpdateMany.mockResolvedValue({});
  mockLock.mockResolvedValue({ count: 1 });
  mockTransaction.mockImplementation(callback => callback({
    reports: { updateMany: mockLock },
    report_sources: { create: mockSourceCreate, update: mockSourceUpdate },
    reported_devices: { create: mockDeviceCreate, update: mockDeviceUpdate },
    reported_issues: {
      create: mockIssueCreate,
      update: mockIssueUpdate,
      updateMany: mockIssuesUpdateMany,
    },
    reported_other_device_names: {
      create: mockNameCreate,
      update: mockNameUpdate,
      updateMany: mockNamesUpdateMany,
    },
  }));
});

describe("updateReportedOtherDeviceNames validation", () => {
  function validNamesFormData() {
    const formData = new FormData();
    formData.set("userId", "user");
    formData.set("deviceId", "12");
    formData.set("reportedOtherDeviceNameCount", "2");
    formData.set("reportedOtherDeviceNameId0", "21");
    formData.set("reportedOtherDeviceNameVendorText0", "Vendor");
    formData.set("reportedOtherDeviceNameProductText0", "");
    formData.set("reportedOtherDeviceNameId1", "22");
    formData.set("reportedOtherDeviceNameVendorText1", "");
    formData.set("reportedOtherDeviceNameProductText1", "");
    formData.set("addedOtherDeviceNameCount", "2");
    formData.set("addedOtherDeviceNameVendor0", "");
    formData.set("addedOtherDeviceNameProduct0", "Product");
    formData.set("addedOtherDeviceNameVendor1", "");
    formData.set("addedOtherDeviceNameProduct1", "");
    return formData;
  }

  test("blocks edits when the owner no longer has a pending report", async () => {
    mockLock.mockResolvedValueOnce({ count: 0 });
    expect((await updateReportedOtherDeviceNames(validNamesFormData())).ok).toBe(false);
    expect(mockLock.mock.calls[0][0]).toMatchObject({
      where: { user_id: "user", status: "pending", reported_devices: { some: { id: BigInt(12), report_element_status: "current" } } },
    });
    expect(mockNameCreate).not.toHaveBeenCalled();
    expect(mockNameUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("supersedes, removes, and adds names while ignoring empty new entries", async () => {
    expect(await updateReportedOtherDeviceNames(validNamesFormData())).toEqual({
      ok: true, data: "Reported other device names updated successfully",
    });
    expect(mockNameCreate).toHaveBeenCalledTimes(2);
    expect(mockNameCreate).toHaveBeenNthCalledWith(1, {
      data: { reported_device_id: BigInt(12), vendor_name: "Vendor", product_name: "" },
    });
    expect(mockNameCreate).toHaveBeenNthCalledWith(2, {
      data: { reported_device_id: BigInt(12), vendor_name: "", product_name: "Product" },
    });
    expect(mockNameUpdate).toHaveBeenCalledTimes(2);
    expect(mockNameUpdate).toHaveBeenNthCalledWith(1, {
      where: { id: BigInt(21), reported_device_id: BigInt(12), report_element_status: "current" },
      data: {
        report_element_status: "superseded",
        report_element_status_updated_at: expect.any(Date),
        report_element_superseded_by_id: BigInt(456),
      },
    });
    expect(mockNameUpdate).toHaveBeenNthCalledWith(2, {
      where: { id: BigInt(22), reported_device_id: BigInt(12), report_element_status: "current" },
      data: { report_element_status: "removed", report_element_status_updated_at: expect.any(Date) },
    });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test("accepts zero counts", async () => {
    const formData = validNamesFormData();
    formData.set("reportedOtherDeviceNameCount", "0");
    formData.set("addedOtherDeviceNameCount", "0");

    expect((await updateReportedOtherDeviceNames(formData)).ok).toBe(true);
    expect(mockNameCreate).not.toHaveBeenCalled();
    expect(mockNameUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["deviceId", null],
    ["deviceId", "invalid"],
    ["reportedOtherDeviceNameCount", null],
    ["reportedOtherDeviceNameCount", "-1"],
    ["reportedOtherDeviceNameCount", "2abc"],
    ["addedOtherDeviceNameCount", "9007199254740992"],
    ["addedOtherDeviceNameCount", "1000"],
    ["reportedOtherDeviceNameId1", null],
    ["reportedOtherDeviceNameId1", "invalid"],
    ["reportedOtherDeviceNameVendorText1", null],
    ["reportedOtherDeviceNameProductText1", null],
    ["addedOtherDeviceNameVendor1", null],
    ["addedOtherDeviceNameProduct1", null],
  ])("rejects invalid %s before writing", async (field, value) => {
    const formData = validNamesFormData();
    if (value === null) formData.delete(field);
    else formData.set(field, value);

    expect((await updateReportedOtherDeviceNames(formData)).ok).toBe(false);
    expect(mockNameCreate).not.toHaveBeenCalled();
    expect(mockNameUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each([
    "userId", "deviceId", "reportedOtherDeviceNameCount", "addedOtherDeviceNameCount",
    "reportedOtherDeviceNameId1", "reportedOtherDeviceNameVendorText1",
    "reportedOtherDeviceNameProductText1", "addedOtherDeviceNameVendor1", "addedOtherDeviceNameProduct1",
  ])("rejects a file in %s before writing", async (field) => {
    const formData = validNamesFormData();
    formData.set(field, new Blob(["input"]), "input.txt");

    expect((await updateReportedOtherDeviceNames(formData)).ok).toBe(false);
    expect(mockNameCreate).not.toHaveBeenCalled();
    expect(mockNameUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("denies mismatched users before validating", async () => {
    mockGetUserId.mockResolvedValue("another user");
    const formData = validNamesFormData();
    formData.delete("deviceId");

    expect(await updateReportedOtherDeviceNames(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockNameCreate).not.toHaveBeenCalled();
    expect(mockNameUpdate).not.toHaveBeenCalled();
  });
});

describe("updateReportedIssues validation", () => {
  function validIssuesFormData() {
    const formData = new FormData();
    formData.set("userId", "user");
    formData.set("deviceId", "12");
    formData.set("reportedIssueCount", "2");
    formData.set("reportedIssueId0", "21");
    formData.set("reportedIssueText0", "Updated issue");
    formData.set("reportedIssueId1", "22");
    formData.set("reportedIssueText1", "");
    formData.set("addedIssueCount", "2");
    formData.set("addedIssueText0", "New issue");
    formData.set("addedIssueText1", "");
    return formData;
  }

  test("blocks edits when the owner no longer has a pending report", async () => {
    mockLock.mockResolvedValueOnce({ count: 0 });
    expect((await updateReportedIssues(validIssuesFormData())).ok).toBe(false);
    expect(mockLock.mock.calls[0][0]).toMatchObject({
      where: { user_id: "user", status: "pending", reported_devices: { some: { id: BigInt(12), report_element_status: "current" } } },
    });
    expect(mockIssueCreate).not.toHaveBeenCalled();
    expect(mockIssueUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("supersedes, removes, and adds issues while ignoring empty new entries", async () => {
    expect(await updateReportedIssues(validIssuesFormData())).toEqual({
      ok: true, data: "Reported issues updated successfully",
    });
    expect(mockIssueCreate).toHaveBeenCalledTimes(2);
    expect(mockIssueCreate).toHaveBeenNthCalledWith(1, {
      data: { reported_device_id: BigInt(12), description: "Updated issue" },
    });
    expect(mockIssueCreate).toHaveBeenNthCalledWith(2, {
      data: { reported_device_id: BigInt(12), description: "New issue" },
    });
    expect(mockIssueUpdate).toHaveBeenCalledTimes(2);
    expect(mockIssueUpdate).toHaveBeenNthCalledWith(1, {
      where: { id: BigInt(21), reported_device_id: BigInt(12), report_element_status: "current" },
      data: {
        report_element_status: "superseded",
        report_element_status_updated_at: expect.any(Date),
        report_element_superseded_by_id: BigInt(456),
      },
    });
    expect(mockIssueUpdate).toHaveBeenNthCalledWith(2, {
      where: { id: BigInt(22), reported_device_id: BigInt(12), report_element_status: "current" },
      data: { report_element_status: "removed", report_element_status_updated_at: expect.any(Date) },
    });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test("accepts zero counts", async () => {
    const formData = validIssuesFormData();
    formData.set("reportedIssueCount", "0");
    formData.set("addedIssueCount", "0");

    expect((await updateReportedIssues(formData)).ok).toBe(true);
    expect(mockIssueCreate).not.toHaveBeenCalled();
    expect(mockIssueUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["deviceId", null],
    ["deviceId", "invalid"],
    ["reportedIssueCount", null],
    ["reportedIssueCount", "-1"],
    ["reportedIssueCount", "2abc"],
    ["addedIssueCount", "9007199254740992"],
    ["addedIssueCount", "1000"],
    ["reportedIssueId1", null],
    ["reportedIssueId1", "invalid"],
    ["reportedIssueText1", null],
    ["addedIssueText1", null],
  ])("rejects invalid %s before writing", async (field, value) => {
    const formData = validIssuesFormData();
    if (value === null) formData.delete(field);
    else formData.set(field, value);

    expect((await updateReportedIssues(formData)).ok).toBe(false);
    expect(mockIssueCreate).not.toHaveBeenCalled();
    expect(mockIssueUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each([
    "userId", "deviceId", "reportedIssueCount", "addedIssueCount",
    "reportedIssueId1", "reportedIssueText1", "addedIssueText1",
  ])("rejects a file in %s before writing", async (field) => {
    const formData = validIssuesFormData();
    formData.set(field, new Blob(["input"]), "input.txt");

    expect((await updateReportedIssues(formData)).ok).toBe(false);
    expect(mockIssueCreate).not.toHaveBeenCalled();
    expect(mockIssueUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("denies mismatched users before validating", async () => {
    mockGetUserId.mockResolvedValue("another user");
    const formData = validIssuesFormData();
    formData.delete("deviceId");

    expect(await updateReportedIssues(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockIssueCreate).not.toHaveBeenCalled();
    expect(mockIssueUpdate).not.toHaveBeenCalled();
  });
});

describe("updateReportedDevice validation", () => {
  function validDeviceFormData() {
    const formData = new FormData();
    formData.set("userId", "user");
    formData.set("reportId", "123");
    formData.set("deviceId", "12");
    formData.set("bus", "USB");
    formData.set("vendorId", "0BDA");
    formData.set("productId", "0xF179");
    formData.set("vendorName", "Vendor");
    formData.set("productName", "Product");
    formData.set("driverName", "driver");
    formData.set("supportStatus", "supported");
    formData.append("reportedIssues", "21");
    formData.append("reportedIssues", "22");
    formData.append("reportedOtherDeviceNames", "31");
    return formData;
  }

  test("blocks edits when the owner no longer has a pending report", async () => {
    mockLock.mockResolvedValueOnce({ count: 0 });
    expect((await updateReportedDevice(validDeviceFormData())).ok).toBe(false);
    expect(mockLock.mock.calls[0][0]).toMatchObject({
      where: { user_id: "user", status: "pending", id: BigInt(123) },
    });
    expect(mockDeviceCreate).not.toHaveBeenCalled();
    expect(mockDeviceUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("normalizes device IDs and moves related entries to the new device", async () => {
    expect(await updateReportedDevice(validDeviceFormData())).toEqual({
      ok: true,
      data: "Report device updated successfully",
    });
    expect(mockDeviceCreate).toHaveBeenCalledWith({
      data: {
        report_id: BigInt(123),
        bus: "USB",
        vendor_id: "0x0bda",
        product_id: "0xf179",
        reported_vendor: "Vendor",
        reported_product: "Product",
        reported_driver: "driver",
        support_status: "supported",
      },
    });
    expect(mockDeviceUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(12), report_id: BigInt(123), report_element_status: "current" },
      data: {
        report_element_status: "superseded",
        report_element_status_updated_at: expect.any(Date),
        report_element_superseded_by_id: BigInt(456),
      },
    });
    expect(mockIssuesUpdateMany).toHaveBeenCalledWith({
      where: { reported_device_id: BigInt(12), report_element_status: "current", id: { in: [BigInt(21), BigInt(22)] } },
      data: { reported_device_id: BigInt(456) },
    });
    expect(mockNamesUpdateMany).toHaveBeenCalledWith({
      where: { reported_device_id: BigInt(12), report_element_status: "current", id: { in: [BigInt(31)] } },
      data: { reported_device_id: BigInt(456) },
    });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test("accepts absent and empty names and empty related ID lists", async () => {
    const formData = validDeviceFormData();
    formData.delete("vendorName");
    formData.set("productName", "");
    formData.delete("driverName");
    formData.delete("reportedIssues");
    formData.delete("reportedOtherDeviceNames");

    expect((await updateReportedDevice(formData)).ok).toBe(true);
    expect(mockDeviceCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ reported_vendor: null, reported_product: "", reported_driver: null }),
    }));
    expect(mockIssuesUpdateMany).toHaveBeenCalledWith({
      where: { reported_device_id: BigInt(12), report_element_status: "current", id: { in: [] } }, data: { reported_device_id: BigInt(456) },
    });
    expect(mockNamesUpdateMany).toHaveBeenCalledWith({
      where: { reported_device_id: BigInt(12), report_element_status: "current", id: { in: [] } }, data: { reported_device_id: BigInt(456) },
    });
  });

  test.each([
    ["reportId", null],
    ["reportId", "1abc"],
    ["deviceId", null],
    ["deviceId", "1abc"],
    ["bus", "  "],
    ["vendorId", "123"],
    ["productId", "zzzz"],
    ["supportStatus", "invalid"],
  ])("rejects invalid %s before writing", async (field, value) => {
    const formData = validDeviceFormData();
    if (value === null) formData.delete(field);
    else formData.set(field, value);

    expect((await updateReportedDevice(formData)).ok).toBe(false);
    expect(mockDeviceCreate).not.toHaveBeenCalled();
    expect(mockDeviceUpdate).not.toHaveBeenCalled();
    expect(mockIssuesUpdateMany).not.toHaveBeenCalled();
    expect(mockNamesUpdateMany).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each(["reportedIssues", "reportedOtherDeviceNames"])(
    "rejects an invalid repeated %s ID before writing",
    async (field) => {
      const formData = validDeviceFormData();
      formData.append(field, "invalid");

      expect(await updateReportedDevice(formData)).toEqual({
        ok: false,
        error: `${field === "reportedIssues" ? "Reported Issues" : "Reported Other Device Names"}: Expected a numeric ID`,
      });
      expect(mockDeviceCreate).not.toHaveBeenCalled();
      expect(mockDeviceUpdate).not.toHaveBeenCalled();
      expect(mockRefresh).not.toHaveBeenCalled();
    },
  );

  test.each([
    "userId", "reportId", "deviceId", "bus", "vendorId", "productId",
    "vendorName", "productName", "driverName", "supportStatus",
    "reportedIssues", "reportedOtherDeviceNames",
  ])("rejects a file in %s before writing", async (field) => {
    const formData = validDeviceFormData();
    formData.set(field, new Blob(["input"]), "input.txt");

    expect((await updateReportedDevice(formData)).ok).toBe(false);
    expect(mockDeviceCreate).not.toHaveBeenCalled();
    expect(mockDeviceUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("denies mismatched users before validating", async () => {
    mockGetUserId.mockResolvedValue("another user");
    const formData = validDeviceFormData();
    formData.delete("deviceId");

    expect(await updateReportedDevice(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockDeviceCreate).not.toHaveBeenCalled();
  });
});

describe("updateReportSource validation", () => {
  function validSourceFormData() {
    const formData = new FormData();
    formData.set("userId", "user");
    formData.set("sourceId", "12");
    formData.set("reportId", "123");
    formData.set("sourceType", "website");
    formData.set("sourceUrl", "https://example.com");
    formData.set("sourceName", "Source");
    return formData;
  }

  test("blocks edits when the owner no longer has a pending report", async () => {
    mockLock.mockResolvedValueOnce({ count: 0 });
    expect((await updateReportSource(validSourceFormData())).ok).toBe(false);
    expect(mockLock.mock.calls[0][0]).toMatchObject({
      where: { user_id: "user", status: "pending", id: BigInt(123) },
    });
    expect(mockSourceCreate).not.toHaveBeenCalled();
    expect(mockSourceUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("creates a source and supersedes the previous source", async () => {
    expect(await updateReportSource(validSourceFormData())).toEqual({
      ok: true,
      data: "Report source updated successfully",
    });
    expect(mockSourceCreate).toHaveBeenCalledWith({
      data: {
        report_id: BigInt(123),
        source_type: "website",
        url: "https://example.com",
        name: "Source",
      },
    });
    expect(mockSourceUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(12), report_id: BigInt(123), report_element_status: "current" },
      data: {
        report_element_status: "superseded",
        report_element_status_updated_at: expect.any(Date),
        report_element_superseded_by_id: BigInt(456),
      },
    });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test("accepts absent and empty optional fields", async () => {
    const formData = validSourceFormData();
    formData.delete("sourceUrl");
    formData.set("sourceName", "");

    expect((await updateReportSource(formData)).ok).toBe(true);
    expect(mockSourceCreate).toHaveBeenCalledWith({
      data: { report_id: BigInt(123), source_type: "website", url: null, name: "" },
    });
  });

  test.each([
    ["sourceId", null],
    ["sourceId", "1abc"],
    ["reportId", null],
    ["reportId", " "],
    ["reportId", "1abc"],
    ["sourceType", null],
    ["sourceType", "invalid"],
  ])("rejects invalid %s before writing", async (field, value) => {
    const formData = validSourceFormData();
    if (value === null) formData.delete(field);
    else formData.set(field, value);

    expect((await updateReportSource(formData)).ok).toBe(false);
    expect(mockSourceCreate).not.toHaveBeenCalled();
    expect(mockSourceUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each(["userId", "sourceId", "reportId", "sourceType", "sourceUrl", "sourceName"])(
    "rejects a file in %s before writing",
    async (field) => {
      const formData = validSourceFormData();
      formData.set(field, new Blob(["input"]), "input.txt");

      expect((await updateReportSource(formData)).ok).toBe(false);
      expect(mockSourceCreate).not.toHaveBeenCalled();
      expect(mockSourceUpdate).not.toHaveBeenCalled();
      expect(mockRefresh).not.toHaveBeenCalled();
    },
  );

  test("denies mismatched users before validating", async () => {
    mockGetUserId.mockResolvedValue("another user");
    const formData = validSourceFormData();
    formData.delete("sourceId");

    expect(await updateReportSource(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockSourceCreate).not.toHaveBeenCalled();
    expect(mockSourceUpdate).not.toHaveBeenCalled();
  });
});

function validFormData() {
  const formData = new FormData();
  formData.set("reportId", "123");
  formData.set("userId", "user");
  formData.set("newStatus", "pending");
  return formData;
}

describe("updateReportStatus validation", () => {
  test("accepts a status with absent optional fields", async () => {
    expect(await updateReportStatus(validFormData())).toEqual({
      ok: true,
      data: "Report status updated successfully",
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(123), user_id: "user", status: "pending" },
      data: { status: "pending" },
    });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  test("saves a withdrawal note and reason", async () => {
    const formData = validFormData();
    formData.set("newStatus", "withdrawn");
    formData.set("withdrawnNote", "Withdrawn note");
    formData.set("reason", "Updated reason");

    expect((await updateReportStatus(formData)).ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(123), user_id: "user", status: "pending" },
      data: {
        status: "withdrawn",
        withdrawn_at: expect.any(Date),
        withdrawn_note: "Withdrawn note",
        reason: "Updated reason",
      },
    });
  });

  test("preserves a missing withdrawal note and omits an empty reason", async () => {
    const formData = validFormData();
    formData.set("newStatus", "withdrawn");
    formData.set("reason", "");

    expect((await updateReportStatus(formData)).ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: BigInt(123), user_id: "user", status: "pending" },
      data: {
        status: "withdrawn",
        withdrawn_at: expect.any(Date),
        withdrawn_note: null,
      },
    });
  });

  test.each([
    ["reportId", null],
    ["reportId", " "],
    ["reportId", "1abc"],
    ["newStatus", null],
    ["newStatus", "invalid"],
    ["newStatus", "resolved"],
    ["newStatus", "under_review"],
  ])("rejects invalid %s before updating", async (field, value) => {
    const formData = validFormData();
    if (value === null) formData.delete(field);
    else formData.set(field, value);

    expect((await updateReportStatus(formData)).ok).toBe(false);
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test.each(["reportId", "userId", "newStatus", "withdrawnNote", "reason"])(
    "rejects a file in %s",
    async (field) => {
      const formData = validFormData();
      formData.set(field, new Blob(["input"]), "input.txt");

      expect((await updateReportStatus(formData)).ok).toBe(false);
      expect(mockUpdate).not.toHaveBeenCalled();
      expect(mockRefresh).not.toHaveBeenCalled();
    },
  );

  test("denies mismatched users before validating", async () => {
    mockGetUserId.mockResolvedValue("another user");
    const formData = validFormData();
    formData.delete("reportId");

    expect(await updateReportStatus(formData)).toEqual({ ok: false, error: "Access denied" });
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
