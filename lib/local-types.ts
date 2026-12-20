import type { Prisma } from "@/app/generated/prisma/client";
import { auth } from "@/lib/auth";


export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type AuthUser = typeof auth.$Infer.Session.user;

export type AuthSession = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>;

export type FullDeviceInfo = Prisma.devicesGetPayload<{
  include: {
    vendors: true;
    drivers: true;
    issues: true;
    other_device_names: true;
  },
}>;

export type SearchDeviceInfo = Prisma.devicesGetPayload<{
  select: {
    id: true;
    name: true;
    bus: true;
    product_id: true;
    vendors: { select: { name: true; usb_id: true; pci_id: true } };
    drivers: { select: { dev_type: true } };
    other_device_names: { select: { vendor_name: true; device_name: true } };
  };
}>;

export type DeviceListEntryProps = {
  id: bigint;
  name: string;
  devType: string;
  bus: string;
  vid: string;
  pid: string;
}

export type ReportWithRelations = Prisma.reportsGetPayload<{
  include: {
    sources: true;
    reported_devices: true;
    user: true;
  };
}>;

export type FullReport = Prisma.reportsGetPayload<{
  include: {
    user: { select: { email: true } };
    sources: {
      include: {
        hwinspect_report: true;
        form_report: true;
      };
    };
    reported_devices: {
      include: {
        reported_issues: true;
        reported_other_device_names: true;
      };
    };
  };
}>;

export type FullReportedDevice = Prisma.reported_devicesGetPayload<{
  include: {
    reported_issues: true;
    reported_other_device_names: true;
  };
}>;

export type SourceWithReports = Prisma.report_sourcesGetPayload<{
  include: {
    hwinspect_report: true;
    form_report: true;
  };
}>;

export type ReportReview = Prisma.report_reviewsGetPayload<{
  include: {
    report: true;
    reviewer: true;
  };
}>;
