"use server";

import prisma from "@/lib/prisma";
import { z } from "zod";
import type { ActionResult } from "@/lib/local-types";
import { deviceIdSchema, formatFieldName, requiredString } from "@/lib/zod-helpers";
import { support_type } from "@/app/generated/prisma/enums";

const addReportedDeviceSchema = z.object({
  vendor_id: deviceIdSchema,
  product_id: deviceIdSchema,
  vendor_name: requiredString,
  product_name: requiredString,
  bus: requiredString,
  support_status: z.enum(support_type),
  driver: z.string(),
});

export default async function addReportedDevice(formData: FormData): Promise<ActionResult<string>> {
  const result = addReportedDeviceSchema.safeParse({
    vendor_id: formData.get("vendor_id"),
    product_id: formData.get("product_id"),
    vendor_name: formData.get("vendor_name"),
    product_name: formData.get("product_name"),
    bus: formData.get("bus"),
    support_status: formData.get("support_status"),
    driver: formData.get("driver"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }

  // this will be the vendor ID for the new devices entry
  let vendorId;

  // check if vendor exists and name matches vendor_name
  const bus_id = result.data.bus === "PCI" ? "pci_id" : "usb_id";
  const vendorEntry = await prisma.vendors.findFirst({
    where: {
      [bus_id]: result.data.vendor_id
    }
  });
  if (vendorEntry) {
    if (vendorEntry.name !== result.data.vendor_name) {
      return { ok: false, error: "Vendor name mismatch, expected " + vendorEntry.name };
    }
    vendorId = vendorEntry.id;
  } else {
    // add new vendor
    const newVendor = await prisma.vendors.create({
      data: {
        [bus_id]: result.data.vendor_id,
        name: result.data.vendor_name
      }
    });
    vendorId = newVendor.id;
  }

  // find driver id, if driver is given
  let driverId: bigint | null = null;
  if (result.data.driver) {
    const driver = await prisma.drivers.findFirst({
      where: { name: result.data.driver }
    });
    if (driver) {
      driverId = driver.id;
    }
  }

  // add device to db
  try {
    await prisma.devices.create({
      data: {
        vendor_id: vendorId,
        product_id: result.data.product_id,
        name: result.data.product_name,
        bus: result.data.bus,
        devs_name: "",
        driver_id: driverId,
        support_status: result.data.support_status,
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: "Failed to add device: " + message };
  }

  return { ok: true, data: "Device added" };
}
