"use client";

import { use, useState } from "react";
import { toast } from "sonner";
import addReportedDevice from "@/app/device/add-reported/[id]/actions"
import { reported_devices } from "@/app/generated/prisma/browser"
import { support_type } from "@/app/generated/prisma/enums"
import { Button, LoadingSpinner } from "@/app/components/Button";

interface AddReportedDeviceProps {
  reportedDevicePromise: Promise<reported_devices | null>;
}

export default function AddReportedDevice({ reportedDevicePromise }: AddReportedDeviceProps) {
  const device = use(reportedDevicePromise);

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setLoading(true);
    const result = await addReportedDevice(formData);
    if (!result.ok) {
      toast.error(result.error)
    } else {
      toast.success("Added")
    }
    setLoading(false);
  }

  if (!device) return <div>Device not found</div>

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-3 gap-2 w-fit"
    >
      <div className="font-bold">
        Vendor ID:
      </div>
      <div className="col-span-2">
        <input
          type="text"
          name="vendor_id"
          defaultValue={device.vendor_id}
          required
        />
      </div>
      <div className="font-bold">
        Product ID:
      </div>
      <div className="col-span-2">
        <input
          type="text"
          name="product_id"
          defaultValue={device.product_id}
          required
        />
      </div>
      <div className="font-bold">
        Vendor Name:
      </div>
      <div className="col-span-2">
        <input
          type="text"
          name="vendor_name"
          defaultValue={device.reported_vendor ?? ""}
          required
        />
      </div>
      <div className="font-bold">
        Product Name:
      </div>
      <div className="col-span-2">
        <input
          type="text"
          name="product_name"
          defaultValue={device.reported_product ?? ""}
          required
        />
      </div>
      <div className="font-bold">
        Bus:
      </div>
      <div className="col-span-2">
        <input
          type="text"
          name="bus"
          defaultValue={device.bus}
          required
        />
      </div>
      <div className="font-bold">
        Support Status:
      </div>
      <div className="col-span-2">
        <select
          name="support_status"
          defaultValue={device.support_status ?? ""}
        >
          {Object.values(support_type).map(
            v => <option key={v} value={v}>{v}</option>
          )}
        </select>
      </div>
      <div className="font-bold">
        Driver:
      </div>
      <div className="col-span-2">
        <input
          type="text"
          name="driver"
          defaultValue={device.reported_driver ?? ""}
        />
      </div>
      <div className="col-span-3">
        <Button type="submit">
          {loading ? <LoadingSpinner /> : "Add"}
        </Button>
      </div>
    </form>
  )
}
