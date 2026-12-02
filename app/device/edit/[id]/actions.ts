'use server'

import { refresh } from "next/cache";
import { support_type } from "@/app/generated/prisma/browser";
import { ActionResult } from "@/lib/local-types";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/check-user-auth";
import { countSchema, formatFieldName, numericId } from "@/lib/zod-helpers";
import { z } from "zod";

type DriverListEntry = {
  id: bigint;
  name: string;
}

const updateDeviceSchema = z.object({
  device_id: numericId,
  support_status: z.enum(support_type),
  driver_id: z.union([z.literal(""), numericId]),
  issues_count: countSchema,
  added_issues_count: countSchema,
  other_device_names_count: countSchema,
  added_other_device_name_count: countSchema,
});

const entriesSchema = z.object({
  issues: z.array(z.object({ id: numericId, text: z.string() })),
  addedIssues: z.array(z.object({ text: z.string() })),
  otherNames: z.array(z.object({ id: numericId, vendor: z.string(), product: z.string() })),
  addedOtherNames: z.array(z.object({ vendor: z.string(), product: z.string() })),
});

async function getDriverList(): Promise<DriverListEntry[]> {
  const drivers = await prisma.drivers.findMany();
  return drivers.map(driver => ({ id: driver.id, name: driver.name }));
}

async function updateDevice(data: FormData): Promise<ActionResult<string>> {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== "editor") {
    return {
      ok: false,
      error: "Access denied"
    }
  }

  const result = updateDeviceSchema.safeParse({
    device_id: data.get("device_id"),
    support_status: data.get("support_status"),
    driver_id: data.get("driver_id"),
    issues_count: data.get("issues_count"),
    added_issues_count: data.get("added_issues_count"),
    other_device_names_count: data.get("other_device_names_count"),
    added_other_device_name_count: data.get("added_other_device_name_count"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }

  const { device_id, support_status, driver_id, issues_count, added_issues_count,
    other_device_names_count, added_other_device_name_count } = result.data;
  const fieldCount = Array.from(data.entries()).length;
  if ([issues_count, added_issues_count, other_device_names_count, added_other_device_name_count]
    .some(count => count > fieldCount)) {
    return { ok: false, error: "Invalid form field counts" };
  }

  const entries = entriesSchema.safeParse({
    issues: Array.from({ length: issues_count }, (_, i) => ({
      id: data.get(`issue_id_${i}`),
      text: data.get(`issue_text_${i}`),
    })),
    addedIssues: Array.from({ length: added_issues_count }, (_, i) => ({
      text: data.get(`added_issue_text_${i}`),
    })),
    otherNames: Array.from({ length: other_device_names_count }, (_, i) => ({
      id: data.get(`other_device_name_id_${i}`),
      vendor: data.get(`other_device_name_vendor_text_${i}`),
      product: data.get(`other_device_name_product_text_${i}`),
    })),
    addedOtherNames: Array.from({ length: added_other_device_name_count }, (_, i) => ({
      vendor: data.get(`added_other_device_name_vendor_${i}`),
      product: data.get(`added_other_device_name_product_${i}`),
    })),
  });
  if (!entries.success) {
    const issue = entries.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const issues = [...entries.data.issues, ...entries.data.addedIssues.map(issue => ({ id: "", ...issue }))];
  const otherNames = [...entries.data.otherNames, ...entries.data.addedOtherNames.map(name => ({ id: "", ...name }))];

  try {
    await prisma.$transaction(async (tx) => {
      await tx.devices.update({
        where: { id: BigInt(device_id) },
        data: {
          support_status,
          driver_id: driver_id === "" || driver_id === "0" ? null : BigInt(driver_id),
        },
      });
      for (const issue of issues) {
        if (issue.text) {
          await tx.issues.upsert({
            where: { id: BigInt(issue.id) },
            update: { description: issue.text },
            create: {
              description: issue.text,
              dev_id: BigInt(device_id)
            }
          });
        } else if (issue.id) {
          await tx.issues.delete({
            where: { id: BigInt(issue.id) }
          });
        }
      }
      for (const otherName of otherNames) {
        if (otherName.vendor || otherName.product) {
          await tx.other_device_names.upsert({
            where: { id: BigInt(otherName.id) },
            update: { vendor_name: otherName.vendor, device_name: otherName.product },
            create: {
              vendor_name: otherName.vendor,
              device_name: otherName.product,
              device_id: BigInt(device_id)
            }
          });
        } else if (otherName.id) {
          await tx.other_device_names.delete({
            where: { id: BigInt(otherName.id) }
          });
        }
      }
    });
  } catch (error) {
    return {
      ok: false,
      error: String(error)
    }
  }

  refresh();

  return {
    ok: true,
    data: "Device updated successfully"
  }
}

export { getDriverList, type DriverListEntry, updateDevice };
