'use server';

import type { FullDeviceInfo, FullReport } from '@/lib/local-types';
import type { ActionResult } from '@/lib/local-types';
import prisma from "@/lib/prisma";


export async function getFullReport(reportId: string): Promise<ActionResult<FullReport | null>> {
  try {
    const report: FullReport | null = await prisma.reports.findUnique({
      where: {
        id: BigInt(reportId),
      },
      include: {
        user: { select: { email: true } },
        sources: {
          where: {
            report_element_status: "current",
          },
          include: {
            hwinspect_report: true,
            form_report: true,
          },
        },
        reported_devices: {
          where: {
            report_element_status: "current",
          },
          include: {
            reported_issues: {
              where: { report_element_status: "current" },
            },
            reported_other_device_names: {
              where: { report_element_status: "current" },
            },
          }
        }
      }
    });
    return { ok: true, data: report };
  } catch {
    return { ok: false, error: "Error fetching report" };
  }
}


export async function getReportDevices(reportId: bigint) {
  const report = await prisma.reports.findFirst({
    where: { id: reportId },
    include: {
      reported_devices: {
        include: {
          reported_issues: true,
          reported_other_device_names: true,
        },
      },
    },
  });

  return report?.reported_devices ?? [];
}


export async function getMatchedDevices(
  reported_devices: FullReport['reported_devices']
): Promise<Map<bigint, FullDeviceInfo[]>> {

  const matchMap = new Map<bigint, FullDeviceInfo[]>();

  const matchedEntries = await Promise.all(
    reported_devices.map(async (device) => {
      const devices: FullDeviceInfo[] = await prisma.devices.findMany({
        where: {
          product_id: device.product_id,
          bus: device.bus,
          vendors: {
            [device.bus === "PCI" ? "pci_id" : "usb_id"]: device.vendor_id,
          },
        },
        include: {
          vendors: true,
          drivers: true,
          issues: true,
          other_device_names: true,
        },
        orderBy: { name: "asc" },
      });

      return [device.id, devices] as const;
    })
  );

  for (const [deviceId, devices] of matchedEntries) {
    matchMap.set(deviceId, devices);
  }

  return matchMap;
}

export async function getReportUserId(reportId: bigint): Promise<ActionResult<string>> {
  try {
    const result = await prisma.reports.findUnique({
      where: { id: reportId },
      select: { user_id: true }
    });
    return { ok: true, data: result?.user_id ?? "" };
  } catch {
    return { ok: false, error: "Error fetching user" };
  }
}
