import prisma from "@/lib/prisma";
import Link from "next/link";
import type { FullDeviceInfo } from "@/lib/local-types";


export default async function DeviceCard({ id }: { id: string }) {

  type Support = {
    words: string;
    color: string;
  };

  const support: { [key: string]: Support } = {
    "supported": {
      words: "Supported",
      color: "text-supported",
    },
    "partial": {
      words: "Partially Supported",
      color: "text-partial"
    },
    "unsupported": {
      words: "Unsupported",
      color: "text-unsupported"
    },
    "unknown": {
      words: "Unknown",
      color: "text-unknown"
    },
    "likely": {
      words: "Likely Supported",
      color: "text-likely"
    },
  };

  const device: FullDeviceInfo | null = await prisma.devices.findUnique({
    where: { id: BigInt(id) },
    include: {
      vendors: true,
      drivers: true,
      issues: true,
      other_device_names: true,
    },
  });

  if (!device) {
    return <p>Device not found</p>;
  }

  const status = support[device.support_status];
  const vendorId = device.bus === "PCI" ? device.vendors?.pci_id : device.vendors?.usb_id;

  return (
    <div className="grid gap-4 wrap-anywhere">
      <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-[minmax(0,max-content)_minmax(0,max-content)]">
        <div>
          <dt className="font-bold">Vendor</dt>
          <dd>{device.vendors?.name ?? "Unknown"}</dd>
        </div>
        <div>
          <dt className="font-bold">Product</dt>
          <dd>{device.name}</dd>
        </div>
        <div>
          <dt className="font-bold">Vendor ID</dt>
          <dd>{vendorId || "Unknown"}</dd>
        </div>
        <div>
          <dt className="font-bold">Product ID</dt>
          <dd>{device.product_id}</dd>
        </div>
        <div>
          <dt className="font-bold">Bus</dt>
          <dd>{device.bus}</dd>
        </div>
        <div>
          <dt className="font-bold">Driver</dt>
          <dd>
            {device.drivers ? (
              <Link
                href={`https://man.openbsd.org/${device.drivers.name}.4`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link underline"
              >
                {device.drivers.name}
                <span className="sr-only"> (manual opens in a new tab)</span>
              </Link>
            ) : "None"}
          </dd>
        </div>
        <div>
          <dt className="font-bold">Support Status</dt>
          <dd className={status.color}>{status.words}</dd>
        </div>
      </dl>

      <section>
        <h2 className="mb-1 font-bold">Known Issues</h2>
        {device.issues.length === 0 ? (
          <p>No known issues</p>
        ) : (
          <ul className="list-disc space-y-2 ps-6">
            {device.issues.map(issue => (
              <li key={issue.id}>{issue.description}</li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-1 font-bold">Products using this VID/PID</h2>
        {device.other_device_names.length === 0 ? (
          <p>No known other names</p>
        ) : (
          <ul className="list-disc space-y-2 ps-6">
            {device.other_device_names.map(otherName => (
              <li key={otherName.id}>{otherName.vendor_name} {otherName.device_name}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
