'use client'

import { useState } from "react";
import { Button } from "@/app/components/Button";
import type { reviewVerifications } from "@/app/report-reviews/verification-data";
import VerificationResult from "./VerificationResult";
import DeviceNameCheck, { type NameCheck } from "./DeviceNameCheck";


interface ReviewVerificationsProps {
  checks?: NameCheck[];
  verifications: Awaited<ReturnType<typeof reviewVerifications>>;
}

export default function ReviewVerifications({ checks = [], verifications }: ReviewVerificationsProps) {
  const [showResults, setShowResults] = useState(false);
  const latestByName = new Map<bigint, bigint>();
  for (const result of verifications) {
    if (!latestByName.has(result.nameId)) latestByName.set(result.nameId, result.id);
  }
  const activeChecks = checks.filter(check => !latestByName.has(check.id));

  return (
    <>
      {activeChecks.length > 0 && (
        <section className="col-span-full mt-4 min-w-0 space-y-2">
          <h3 className="font-semibold">Device name checks</h3>
          <p className="text-sm">Review the Brave snippets yourself or ask OpenAI to assess them.</p>
          <ul className="space-y-3">
            {activeChecks.map(check => (
              <DeviceNameCheck key={check.id} {...check} onSaved={() => setShowResults(true)} />
            ))}
          </ul>
        </section>
      )}
      {verifications.length > 0 && (
        <section className="col-span-full mt-4 min-w-0 space-y-3">
          <Button type="button" onClick={() => setShowResults(open => !open)}>
            {showResults ? "Hide verification results" : "View verification results"}
          </Button>
          {showResults && <h3 className="font-semibold">Device name checks for this report</h3>}
          {showResults && verifications.map(result => (
            <article key={result.id} className="space-y-3 rounded border p-3">
              <time className="text-sm" dateTime={result.createdAt.toISOString()}>
                {result.createdAt.toLocaleString()}
              </time>
              {!result.model && latestByName.get(result.nameId) === result.id &&
                checks.some(check => check.id === result.nameId) ? (
                <ul>
                  <DeviceNameCheck id={result.nameId} name={result.name} device={result.device} latest={result} />
                </ul>
              ) : (
                <>
                  <h3 className="font-semibold wrap-anywhere">
                    {result.name} <code>{result.device}</code>
                  </h3>
                  <VerificationResult result={result} />
                </>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
