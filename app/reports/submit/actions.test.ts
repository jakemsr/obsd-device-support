import { beforeAll, beforeEach, describe, expect, jest, test } from '@jest/globals';

const mockGetUserId = jest.fn<() => Promise<string | null>>();
const mockReportCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockSourceCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockFormCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockDeviceCreate = jest.fn<(args: unknown) => Promise<{ id: bigint }>>();
const mockIssueCreateMany = jest.fn<(args: unknown) => Promise<{ count: number }>>();
const mockNameCreateMany = jest.fn<(args: unknown) => Promise<{ count: number }>>();

jest.mock('@/lib/check-user-auth', () => ({ getUserId: mockGetUserId }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    reports: { create: mockReportCreate },
    report_sources: { create: mockSourceCreate },
    form_reports: { create: mockFormCreate },
    reported_devices: { create: mockDeviceCreate },
    reported_issues: { createMany: mockIssueCreateMany },
    reported_other_device_names: { createMany: mockNameCreateMany },
  },
}));

let reportSubmission: typeof import('./actions').reportSubmission;

beforeAll(async () => {
  ({ reportSubmission } = await import('./actions'));
});

function validForm() {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    user_id: 'user',
    reason: 'New device',
    bus: 'USB',
    vendor_id: '0BDA',
    product_id: '0xF179',
    reported_vendor: 'Vendor',
    reported_product: 'Product',
    reported_driver: 'urtwn',
    support_status: 'supported',
    source_name: '',
    source_type: 'observation',
    numIssues: '1',
    issue0: 'Connection drops',
    numOtherNames: '1',
    otherNameVendor0: 'Alternate vendor',
    otherNameProduct0: 'Alternate name',
  })) form.set(key, value);
  return form;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUserId.mockResolvedValue('user');
  for (const mock of [mockReportCreate, mockSourceCreate, mockFormCreate, mockDeviceCreate]) {
    mock.mockResolvedValue({ id: BigInt(1) });
  }
  mockIssueCreateMany.mockResolvedValue({ count: 1 });
  mockNameCreateMany.mockResolvedValue({ count: 1 });
});

describe('reportSubmission validation', () => {
  test('accepts valid form fields and normalizes device IDs', async () => {
    expect((await reportSubmission(validForm())).ok).toBe(true);
    expect(mockDeviceCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ vendor_id: '0x0bda', product_id: '0xf179' }),
    }));
    expect(mockSourceCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ url: null }),
    }));
    expect(mockIssueCreateMany).toHaveBeenCalledWith({
      data: [{
        reported_device_id: BigInt(1),
        description: 'Connection drops',
      }],
    });
    expect(mockNameCreateMany).toHaveBeenCalledWith({
      data: [{
        reported_device_id: BigInt(1),
        vendor_name: 'Alternate vendor',
        product_name: 'Alternate name',
      }],
    });
  });

  test('bulk creates only non-empty reported issues', async () => {
    const form = validForm();
    form.set('numIssues', '3');
    form.set('issue0', 'Connection drops');
    form.set('issue1', '');
    form.set('issue2', 'Device disconnects');

    expect((await reportSubmission(form)).ok).toBe(true);
    expect(mockIssueCreateMany).toHaveBeenCalledWith({
      data: [
        { reported_device_id: BigInt(1), description: 'Connection drops' },
        { reported_device_id: BigInt(1), description: 'Device disconnects' },
      ],
    });
  });

  test('bulk creates other device names with at least one non-empty field', async () => {
    const form = validForm();
    form.set('numOtherNames', '3');
    form.set('otherNameVendor0', 'Alternate vendor');
    form.set('otherNameProduct0', '');
    form.set('otherNameVendor1', '');
    form.set('otherNameProduct1', 'Alternate product');
    form.set('otherNameVendor2', '');
    form.set('otherNameProduct2', '');

    expect((await reportSubmission(form)).ok).toBe(true);
    expect(mockNameCreateMany).toHaveBeenCalledWith({
      data: [
        { reported_device_id: BigInt(1), vendor_name: 'Alternate vendor', product_name: '' },
        { reported_device_id: BigInt(1), vendor_name: '', product_name: 'Alternate product' },
      ],
    });
  });

  test.each([
    ['vendor_id', '123'],
    ['bus', 'invalid'],
    ['support_status', 'invalid'],
    ['source_type', 'invalid'],
    ['numIssues', '1garbage'],
    ['numOtherNames', '999999999999999999999999'],
  ])('rejects invalid %s before writing', async (key, value) => {
    const form = validForm();
    form.set(key, value);
    expect((await reportSubmission(form)).ok).toBe(false);
    expect(mockReportCreate).not.toHaveBeenCalled();
  });

  test('rejects missing indexed fields and file values', async () => {
    const form = validForm();
    form.delete('otherNameProduct0');
    expect((await reportSubmission(form)).ok).toBe(false);
    form.set('otherNameProduct0', 'Alternate name');
    form.set('issue0', new Blob(['not a string']));
    expect((await reportSubmission(form)).ok).toBe(false);
    expect(mockReportCreate).not.toHaveBeenCalled();
  });

  test('rejects a user who is not authenticated as the submitted user', async () => {
    mockGetUserId.mockResolvedValue('someone else');
    expect((await reportSubmission(validForm())).ok).toBe(false);
    expect(mockReportCreate).not.toHaveBeenCalled();
  });
});
