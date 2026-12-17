import 'dotenv/config';
import { argv } from "process";
import { buildQuery, fetchBraveContext, buildEvidence, verifyDeviceName, getOverallVerdict } from "../lib/device-name-verification.ts";

async function main() {

  const braveOnly = argv[2] === "--brave-only";
  const [vendorID, productID, ...nameParts] = argv.slice(braveOnly ? 3 : 2);
  const name = nameParts.join(" ");

  if (!vendorID || !productID || !name) {
    console.error(
      "Usage: verify-device-names [--brave-only] <vendor-id> <product-id> <device-name>"
    );
    process.exit(1);
  }

  const query = buildQuery(vendorID, productID, name);
  console.log("Query:", query);

  const braveContext = await fetchBraveContext(query);
  const evidence = buildEvidence(braveContext);
  console.dir(evidence, { depth: null });
  const count = evidence.reduce((total, source) => total + source.snippets.length, 0);
  console.log(`Brave returned ${count} snippets from ${evidence.length} sources.`);
  if (braveOnly || !count) return;

  const result = await verifyDeviceName(
    vendorID,
    productID,
    name,
    evidence
  );
  console.dir(result, { depth: null });

  const overallVerdict = getOverallVerdict(result.evidence);
  console.log("Overall Verdict:", overallVerdict);

}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
