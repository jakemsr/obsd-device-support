"use server";

import prisma from "@/lib/prisma";
import type { ActionResult, SearchDeviceInfo } from "@/lib/local-types";


export async function searchDevices(
  search: string,
  bus: string,
  devType: string
): Promise<ActionResult<SearchDeviceInfo[]>> {

  const searchTerms = search
    ? search.trim().split(/\s+/).filter(Boolean)
    : [];

  const searchFilter = searchTerms.length
    ? {
      AND: searchTerms.map((term) => ({
        OR: [
          {
            name: {
              contains: term,
              mode: "insensitive" as const,
            },
          },
          {
            vendors: {
              is: {
                name: {
                  contains: term,
                  mode: "insensitive" as const,
                },
              },
            },
          },
          {
            other_device_names: {
              some: {
                OR: [
                  {
                    device_name: {
                      contains: term,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    vendor_name: {
                      contains: term,
                      mode: "insensitive" as const,
                    },
                  },
                ],
              },
            },
          },
        ],
      })),
    }
    : {};

  const baseWhere = {
    ...searchFilter,
    ...(bus ? { bus } : {}),
  };

  const queryWhere = devType
    ? {
      ...baseWhere,
      drivers: {
        dev_type: devType,
      },
    }
    : baseWhere;

  try {
    const devices: SearchDeviceInfo[] = await prisma.devices.findMany({
      where: queryWhere,
      orderBy: [
        { name: "asc" },
        { vendors: { name: "asc" } },
        { product_id: "asc" },
      ],
      select: {
        id: true,
        name: true,
        bus: true,
        product_id: true,
        vendors: { select: { name: true, usb_id: true, pci_id: true } },
        drivers: { select: { dev_type: true } },
        other_device_names: { select: { vendor_name: true, device_name: true } },
      }
    });
    return { ok: true, data: devices };
  } catch {
    return { ok: false, error: "There was an error fetching the devices" };
  }
}
