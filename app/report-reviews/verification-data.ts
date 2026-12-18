import prisma from "@/lib/prisma";
import { cache } from "react";
import type { Prisma } from "@/app/generated/prisma/client";
import { getOverallVerdict } from "@/lib/device-name-verification";
import { z } from "zod";

export const withSources = {
  sources: { orderBy: { source_id: "asc" } },
} as const;

type RecordWithSources = Prisma.reported_name_verificationsGetPayload<{
  include: typeof withSources;
}>;

export function verificationView(record: RecordWithSources) {
  const sources = record.sources.map(source => ({
    ...source,
    snippets: z.array(z.string()).parse(source.snippets),
  }));
  const assessed = sources.flatMap(s => s.assessment && s.explanation !== null
    ? [{ source_id: s.source_id, assessment: s.assessment, explanation: s.explanation }]
    : []);
  return {
    id: record.id,
    query: record.search_query,
    model: record.model,
    sources,
    verdict: assessed.length && assessed.length === sources.length
      ? getOverallVerdict(assessed) : null,
  };
}

export type Verification = ReturnType<typeof verificationView>;

export const reviewVerifications = cache(async (reportId: bigint) => {
  const records = await prisma.reported_name_verifications.findMany({
    where: {
      reported_name: {
        report_element_status: "current",
        reported_device: {
          report_id: reportId,
          report_element_status: "current",
        },
      },
    },
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    include: {
      ...withSources,
      reported_name: {
        select: {
          vendor_name: true,
          product_name: true,
          reported_device: { select: { bus: true, vendor_id: true, product_id: true } },
        },
      },
    },
  });
  return records.map(record => {
    const { vendor_name, product_name, reported_device } = record.reported_name;
    const { bus, vendor_id, product_id } = reported_device;
    return {
      ...verificationView(record),
      nameId: record.reported_other_name_id,
      name: `${vendor_name} ${product_name}`.trim(),
      device: `${bus} ${vendor_id}:${product_id}`,
      createdAt: record.created_at,
    };
  });
});
