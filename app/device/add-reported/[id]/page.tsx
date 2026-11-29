import prisma from "@/lib/prisma";
import AddReportedDevice from "@/app/components/device/AddReportedDevice";
import { Suspense } from "react";


export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const devicePromise = prisma.reported_devices.findFirst({
    where: { id: BigInt(id) }
  });

  return (
    <div className="px-4">
      <h1 className="font-bold text-2xl text-center">
        Add reported device
      </h1>
      <Suspense fallback="Loading...">
        <AddReportedDevice reportedDevicePromise={devicePromise} />
      </Suspense>
    </div>
  )
}
