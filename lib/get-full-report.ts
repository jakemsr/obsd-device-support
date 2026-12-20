import "server-only";

import { cache } from "react";
import type { ActionResult, FullReport } from "@/lib/local-types";
import prisma from "@/lib/prisma";

export const getFullReport = cache(async (reportId: string): Promise<ActionResult<FullReport | null>> => {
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
});
