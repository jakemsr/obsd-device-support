import 'dotenv/config';
import { parseArgs } from "node:util";
import { buildQuery, fetchBraveContext, buildEvidence, verifyDeviceName, getOverallVerdict } from "../lib/device-name-verification.ts";

async function main() {

  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "brave-only": { type: "boolean" },
      bus: { type: "string", default: "USB" },
    },
  });
  const bus = values.bus.toUpperCase();
  const [vendorID, productID, ...nameParts] = positionals;
  const name = nameParts.join(" ");

  if (!["USB", "PCI"].includes(bus) || !vendorID || !productID || !name) {
    console.error(
      "Usage: verify-device-names [--brave-only] [--bus USB|PCI] <vendor-id> <product-id> <device-name>"
    );
    process.exit(1);
  }

  const query = buildQuery(vendorID, productID, name, bus);
  console.log("Query:", query);

  const braveContext = await fetchBraveContext(query);
  const evidence = buildEvidence(braveContext);
  console.dir(evidence, { depth: null });
  const count = evidence.reduce((total, source) => total + source.snippets.length, 0);
  console.log(`Brave returned ${count} snippets from ${evidence.length} sources.`);
  if (values["brave-only"] || !count) return;

  const result = await verifyDeviceName(
    vendorID,
    productID,
    name,
    evidence,
    bus
  );
  console.dir(result, { depth: null });

  const overallVerdict = getOverallVerdict(result.evidence);
  console.log("Overall Verdict:", overallVerdict);

}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
