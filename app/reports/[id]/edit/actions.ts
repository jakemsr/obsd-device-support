'use server'

import { refresh } from 'next/cache';
import { report_status, report_element_status, source_type, support_type } from '@/app/generated/prisma/enums'
import prisma from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import type { ActionResult } from '@/lib/local-types'
import { getUserId } from '@/lib/check-user-auth';
import { countSchema, deviceIdSchema, formatFieldName, numericId, requiredString } from '@/lib/zod-helpers';
import { z } from 'zod';

const updateReportStatusSchema = z.object({
  reportId: numericId,
  userId: requiredString,
  newStatus: z.enum(report_status),
  withdrawnNote: z.string().nullable(),
  reason: z.string().nullable(),
});

const updateReportSourceSchema = z.object({
  userId: requiredString,
  sourceId: numericId,
  reportId: numericId,
  sourceType: z.enum(source_type),
  sourceUrl: z.string().nullable(),
  sourceName: z.string().nullable(),
});

const updateReportedDeviceSchema = z.object({
  reportId: numericId,
  userId: requiredString,
  deviceId: numericId,
  bus: requiredString,
  vendorId: requiredString.pipe(deviceIdSchema),
  productId: requiredString.pipe(deviceIdSchema),
  vendorName: z.string().nullable(),
  productName: z.string().nullable(),
  driverName: z.string().nullable(),
  supportStatus: z.enum(support_type),
  reportedIssues: z.array(numericId),
  reportedOtherDeviceNames: z.array(numericId),
});

const updateReportedIssuesSchema = z.object({
  userId: requiredString,
  deviceId: numericId,
  reportedIssueCount: countSchema,
  addedIssueCount: countSchema,
});

const reportedIssueEntriesSchema = z.object({
  existing: z.array(z.object({ id: numericId, text: z.string() })),
  added: z.array(z.object({ text: z.string() })),
});

const updateReportedOtherDeviceNamesSchema = z.object({
  userId: requiredString,
  deviceId: numericId,
  reportedOtherDeviceNameCount: countSchema,
  addedOtherDeviceNameCount: countSchema,
});

const reportedOtherDeviceNameEntriesSchema = z.object({
  existing: z.array(z.object({ id: numericId, vendor: z.string(), product: z.string() })),
  added: z.array(z.object({ vendor: z.string(), product: z.string() })),
});

export async function updateReportStatus(formData: FormData): Promise<ActionResult<string>> {
  const userId = formData.get("userId");

  if (typeof userId !== "string" || !userId || userId !== await getUserId()) {
    return {
      ok: false,
      error: "Access denied"
    };
  }

  const result = updateReportStatusSchema.safeParse({
    reportId: formData.get("reportId"),
    userId,
    newStatus: formData.get("newStatus"),
    withdrawnNote: formData.get("withdrawnNote"),
    reason: formData.get("reason"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const { reportId, newStatus, withdrawnNote, reason } = result.data;

  try {
    await prisma.reports.update({
      where: { id: BigInt(reportId) },
      data: {
        status: newStatus,
        ...(newStatus === "withdrawn" &&
        {
          withdrawn_at: new Date(),
          withdrawn_note: withdrawnNote
        }),
        ...(reason && { reason })
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2025") {
        return {
          ok: false,
          error: "The report does not exist",
        };
      }
    }
    return {
      ok: false,
      error: "Something went wrong while updating the report status"
    };
  }

  refresh();

  return {
    ok: true,
    data: "Report status updated successfully"
  };
}


export async function updateReportSource(formData: FormData): Promise<ActionResult<string>> {
  const userId = formData.get("userId");

  if (typeof userId !== "string" || !userId || userId !== await getUserId()) {
    return {
      ok: false,
      error: "Access denied"
    };
  }

  const result = updateReportSourceSchema.safeParse({
    userId,
    sourceId: formData.get("sourceId"),
    reportId: formData.get("reportId"),
    sourceType: formData.get("sourceType"),
    sourceUrl: formData.get("sourceUrl"),
    sourceName: formData.get("sourceName"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const { sourceId, reportId, sourceType, sourceUrl, sourceName } = result.data;

  try {
    await prisma.$transaction(async (tx) => {
      const newSource = await tx.report_sources.create({
        data: {
          report_id: BigInt(reportId),
          source_type: sourceType,
          url: sourceUrl,
          name: sourceName,
        }
      });
      await tx.report_sources.update({
        where: { id: BigInt(sourceId) },
        data: {
          report_element_status: report_element_status.superseded,
          report_element_status_updated_at: new Date(),
          report_element_superseded_by_id: newSource.id,
        }
      });
    });
  } catch {
    return {
      ok: false,
      error: "Something went wrong while updating the report source"
    };
  }

  refresh();

  return {
    ok: true,
    data: "Report source updated successfully"
  };
}

export async function updateReportedDevice(formData: FormData): Promise<ActionResult<string>> {
  const userId = formData.get("userId");

  if (typeof userId !== "string" || !userId || userId !== await getUserId()) {
    return {
      ok: false,
      error: "Access denied"
    };
  }

  const result = updateReportedDeviceSchema.safeParse({
    reportId: formData.get("reportId"),
    userId,
    deviceId: formData.get("deviceId"),
    bus: formData.get("bus"),
    vendorId: formData.get("vendorId"),
    productId: formData.get("productId"),
    vendorName: formData.get("vendorName"),
    productName: formData.get("productName"),
    driverName: formData.get("driverName"),
    supportStatus: formData.get("supportStatus"),
    reportedIssues: formData.getAll("reportedIssues"),
    reportedOtherDeviceNames: formData.getAll("reportedOtherDeviceNames"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = typeof issue.path[issue.path.length - 1] === "number"
      ? issue.path.slice(0, -1) : issue.path;
    return { ok: false, error: `${formatFieldName(path)}: ${issue.message}` };
  }
  const { reportId, deviceId, bus, vendorId, productId, vendorName, productName,
    driverName, supportStatus, reportedIssues, reportedOtherDeviceNames } = result.data;

  try {
    await prisma.$transaction(async (tx) => {
      const newDevice = await tx.reported_devices.create({
        data: {
          report_id: BigInt(reportId),
          bus: bus,
          vendor_id: vendorId,
          product_id: productId,
          reported_vendor: vendorName,
          reported_product: productName,
          reported_driver: driverName,
          support_status: supportStatus,
        }
      });
      await tx.reported_devices.update({
        where: { id: BigInt(deviceId) },
        data: {
          report_element_status: report_element_status.superseded,
          report_element_status_updated_at: new Date(),
          report_element_superseded_by_id: newDevice.id,
        }
      });
      await tx.reported_issues.updateMany({
        where: { id: { in: reportedIssues.map(id => BigInt(id)) } },
        data: {
          reported_device_id: newDevice.id,
        }
      });
      await tx.reported_other_device_names.updateMany({
        where: { id: { in: reportedOtherDeviceNames.map(id => BigInt(id)) } },
        data: {
          reported_device_id: newDevice.id,
        }
      });
    });
  } catch {
    return {
      ok: false,
      error: "Something went wrong while updating the reported device"
    };
  }

  refresh();

  return {
    ok: true,
    data: "Report device updated successfully"
  };
}

export async function updateReportedIssues(formData: FormData): Promise<ActionResult<string>> {
  const userId = formData.get("userId");

  if (typeof userId !== "string" || !userId || userId !== await getUserId()) {
    return {
      ok: false,
      error: "Access denied"
    };
  }

  const result = updateReportedIssuesSchema.safeParse({
    userId,
    deviceId: formData.get("deviceId"),
    reportedIssueCount: formData.get("reportedIssueCount"),
    addedIssueCount: formData.get("addedIssueCount"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const { deviceId, reportedIssueCount, addedIssueCount } = result.data;

  const fieldCount = Array.from(formData.entries()).length;
  if (reportedIssueCount > fieldCount || addedIssueCount > fieldCount) {
    return { ok: false, error: "Invalid form field counts" };
  }

  const entries = reportedIssueEntriesSchema.safeParse({
    existing: Array.from({ length: reportedIssueCount }, (_, i) => ({
      id: formData.get(`reportedIssueId${i}`),
      text: formData.get(`reportedIssueText${i}`),
    })),
    added: Array.from({ length: addedIssueCount }, (_, i) => ({
      text: formData.get(`addedIssueText${i}`),
    })),
  });
  if (!entries.success) {
    const issue = entries.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const reportedIssues = [...entries.data.existing, ...entries.data.added.map(issue => ({ id: "", ...issue }))];

  try {
    for (const issue of reportedIssues) {
      if (issue.text) {
        await prisma.$transaction(async (tx) => {
          const newIssue = await tx.reported_issues.create({
            data: {
              reported_device_id: BigInt(deviceId),
              description: issue.text,
            }
          });
          // if the issue has an id, it is an existing issue that is being superseded
          if (issue.id) {
            await tx.reported_issues.update({
              where: { id: BigInt(issue.id) },
              data: {
                report_element_status: report_element_status.superseded,
                report_element_status_updated_at: new Date(),
                report_element_superseded_by_id: newIssue.id,
              }
            });
          }
        });
      } else {
        // don't try to remove empty new issues
        if (issue.id) {
          await prisma.reported_issues.update({
            where: { id: BigInt(issue.id) },
            data: {
              report_element_status: report_element_status.removed,
              report_element_status_updated_at: new Date(),
            }
          });
        }
      }
    }
  } catch {
    return {
      ok: false,
      error: "Something went wrong while updating the reported issues"
    };
  }

  refresh();

  return {
    ok: true,
    data: "Reported issues updated successfully"
  };
}

export async function updateReportedOtherDeviceNames(formData: FormData): Promise<ActionResult<string>> {
  const userId = formData.get("userId");

  if (typeof userId !== "string" || !userId || userId !== await getUserId()) {
    return {
      ok: false,
      error: "Access denied"
    };
  }

  const result = updateReportedOtherDeviceNamesSchema.safeParse({
    userId,
    deviceId: formData.get("deviceId"),
    reportedOtherDeviceNameCount: formData.get("reportedOtherDeviceNameCount"),
    addedOtherDeviceNameCount: formData.get("addedOtherDeviceNameCount"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const { deviceId, reportedOtherDeviceNameCount, addedOtherDeviceNameCount } = result.data;

  const fieldCount = Array.from(formData.entries()).length;
  if (reportedOtherDeviceNameCount > fieldCount || addedOtherDeviceNameCount > fieldCount) {
    return { ok: false, error: "Invalid form field counts" };
  }

  const entries = reportedOtherDeviceNameEntriesSchema.safeParse({
    existing: Array.from({ length: reportedOtherDeviceNameCount }, (_, i) => ({
      id: formData.get(`reportedOtherDeviceNameId${i}`),
      vendor: formData.get(`reportedOtherDeviceNameVendorText${i}`),
      product: formData.get(`reportedOtherDeviceNameProductText${i}`),
    })),
    added: Array.from({ length: addedOtherDeviceNameCount }, (_, i) => ({
      vendor: formData.get(`addedOtherDeviceNameVendor${i}`),
      product: formData.get(`addedOtherDeviceNameProduct${i}`),
    })),
  });
  if (!entries.success) {
    const issue = entries.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const reportedOtherDeviceNames = [...entries.data.existing, ...entries.data.added.map(name => ({ id: "", ...name }))];

  try {
    for (const name of reportedOtherDeviceNames) {
      if (name.vendor || name.product) {
        await prisma.$transaction(async (tx) => {
          const newName = await tx.reported_other_device_names.create({
            data: {
              reported_device_id: BigInt(deviceId),
              vendor_name: name.vendor,
              product_name: name.product,
            }
          });
          // if the name has an id, it is an existing product that is being superseded
          if (name.id) {
            await tx.reported_other_device_names.update({
              where: { id: BigInt(name.id) },
              data: {
                report_element_status: report_element_status.superseded,
                report_element_status_updated_at: new Date(),
                report_element_superseded_by_id: newName.id,
              }
            });
          }
        });
      } else {
        // if the name has an id but no vendor or product, it is being removed
        if (name.id) {
          await prisma.reported_other_device_names.update({
            where: { id: BigInt(name.id) },
            data: {
              report_element_status: report_element_status.removed,
              report_element_status_updated_at: new Date(),
            }
          });
        }
      }
    }
  } catch {
    return {
      ok: false,
      error: "Something went wrong while updating the reported other device names"
    };
  }

  refresh();

  return {
    ok: true,
    data: "Reported other device names updated successfully"
  };
}
