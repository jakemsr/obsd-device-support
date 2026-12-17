import prisma from "@/lib/prisma";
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

export async function latestVerifications(ids: bigint[]) {
  const results = new Map<bigint, Verification>();
  if (!ids.length) return results;
  const names = await prisma.reported_other_device_names.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      reportedNameVerifications: {
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        take: 1,
        include: withSources,
      },
    },
  });
  for (const name of names) {
    const latest = name.reportedNameVerifications[0];
    if (latest) results.set(name.id, verificationView(latest));
  }
  return results;
}
