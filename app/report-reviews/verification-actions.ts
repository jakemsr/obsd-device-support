"use server";

import { getCurrentUser } from "@/lib/check-user-auth";
import prisma from "@/lib/prisma";
import {
  buildEvidence, buildQuery, fetchBraveContext, promptVersion,
  verificationModel, verifyDeviceName,
} from "@/lib/device-name-verification";
import { verificationView, withSources, type Verification } from "./verification-data";
import { z } from "zod";

type Result = { data: Verification } | { error: string };

async function getClaim(id: bigint, startSearch = false) {
  const user = await getCurrentUser();
  if (user?.role !== "editor" || typeof id !== "bigint") return null;
  const eligibleReport = {
    user_id: { not: user.id },
    reportReviews: { none: { reviewer_id: user.id, completed_at: { not: null } } },
  };
  if (startSearch) {
    // Commit the transition before reading the device IDs or contacting Brave.
    // An in-flight owner edit must finish before we build the query.
    await prisma.reports.updateMany({
      where: {
        ...eligibleReport,
        status: "pending",
        reported_devices: { some: {
          report_element_status: "current",
          reported_other_device_names: { some: { id, report_element_status: "current" } },
        } },
      },
      data: { status: "under_review" },
    });
  }
  const name = await prisma.reported_other_device_names.findFirst({
    where: {
      id,
      report_element_status: "current",
      reported_device: {
        report_element_status: "current",
        report: {
          ...eligibleReport,
          ...(startSearch && { status: { not: "pending" } }),
        },
      },
    },
    include: { reported_device: true },
  });
  if (!name) return null;
  const { vendor_id, product_id, bus } = name.reported_device;
  return { vendor_id, product_id, bus, name: `${name.vendor_name} ${name.product_name}`.trim() };
}

export async function searchName(id: bigint): Promise<Result> {
  let stage = "start the review and retrieve";
  try {
    const claim = await getClaim(id, true);
    if (!claim) return { error: "This name is unavailable for review." };
    const query = buildQuery(claim.vendor_id, claim.product_id, claim.name, claim.bus);
    stage = "retrieve";
    const evidence = buildEvidence(await fetchBraveContext(query));
    stage = "save";
    const record = await prisma.reported_name_verifications.create({
      data: {
        reported_other_name_id: id,
        search_query: query,
        sources: {
          create: evidence.map(({ source_id, url, title, hostname, snippets }) => ({
            source_id, url, title, hostname, snippets,
          })),
        },
      },
      include: withSources,
    });
    stage = "display";
    return { data: verificationView(record) };
  } catch (error) {
    console.error(`[searchName] Failed to ${stage} Brave results for name ${id}`, error);
    return { error: `Could not ${stage} Brave results. Try again.` };
  }
}

const assessments = z.array(z.object({
  source_id: z.number().int(),
  assessment: z.enum(["supports", "contradicts", "insufficient"]),
  explanation: z.string().trim().min(1),
}));

export async function assessName(id: bigint, verificationId: bigint): Promise<Result> {
  let stage = "load saved evidence";
  try {
    const claim = await getClaim(id);
    if (!claim || typeof verificationId !== "bigint") return { error: "This name is unavailable for review." };
    const record = await prisma.reported_name_verifications.findFirst({
      where: { id: verificationId, reported_other_name_id: id, search_provider: "brave" },
      include: withSources,
    });
    if (!record) return { error: "Search results unavailable." };
    const view = verificationView(record);
    if (view.model) return { data: view };
    if (!view.sources.some(s => s.snippets.length)) return { error: "No snippets to assess." };

    const evidence = view.sources.map(({ source_id, url, title, hostname, snippets }) => ({
      source_id, url, title: title ?? undefined, hostname: hostname ?? undefined, snippets,
    }));
    stage = "request the OpenAI assessment";
    const result = await verifyDeviceName(
      claim.vendor_id, claim.product_id, claim.name, evidence, claim.bus
    );
    stage = "validate the OpenAI assessment";
    const rows = assessments.parse(result.evidence);
    if (rows.length !== evidence.length ||
        !evidence.every(s => rows.some(r => r.source_id === s.source_id))) {
      console.error(`[assessName] Source mismatch for name ${id}, verification ${verificationId}`, {
        expected: evidence.map(s => s.source_id), received: rows.map(r => r.source_id),
      });
      return { error: "OpenAI did not assess each source exactly once. Try again." };
    }
    stage = "save the OpenAI assessment";
    const saved = await prisma.reported_name_verifications.update({
      where: { id: verificationId, model: null },
      data: {
        model: verificationModel,
        prompt_version: promptVersion,
        sources: {
          update: rows.map(({ source_id, assessment, explanation }) => ({
            where: { verification_id_source_id: { verification_id: verificationId, source_id } },
            data: { assessment, explanation },
          })),
        },
      },
      include: withSources,
    });
    stage = "display the OpenAI assessment";
    return { data: verificationView(saved) };
  } catch (error) {
    console.error(`[assessName] Failed to ${stage} for name ${id}, verification ${verificationId}`, error);
    return { error: `Could not ${stage}. Your Brave snippets are still available.` };
  }
}
