import Link from "next/link";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { Button } from "@/app/components/Button";


const getDeviceTypes = unstable_cache(
  async (): Promise<string[]> => {
    const deviceTypes = await prisma.drivers.findMany({
      distinct: ["dev_type"],
      select: {
        dev_type: true,
      },
    });

    return deviceTypes.map((driver) => driver.dev_type)
      .sort((a, b) => a.localeCompare(b));
  },
  ['homepage-key-1'], // cache key
  {
    tags: ['homepage'],
    revalidate: 60, // revalidate every 60 seconds
  }
)

const getBusTypes = unstable_cache(
  async (): Promise<string[]> => {
    const busTypes = await prisma.devices.findMany({
      distinct: ["bus"],
      select: {
        bus: true,
      },
    });

    return busTypes.map((device) => device.bus)
      .sort((a, b) => a.localeCompare(b));
  },
  ['homepage-key-2'], // cache key
  {
    tags: ['homepage'],
    revalidate: 60, // revalidate every 60 seconds
  }
);


export default async function SearchFields() {
  const [deviceTypes, busTypes] = await Promise.all([
    getDeviceTypes(),
    getBusTypes(),
  ]);

  return (
    <>
      <div className="mt-4 w-full">
        <form action="/search" method="get" role="search" aria-labelledby="device-search-heading" className="flex flex-wrap items-end justify-center gap-3">
          <div className="flex min-w-0 max-w-full grow basis-56 flex-col gap-1 sm:grow-0">
            <label htmlFor="search">Device name</label>
            <input
              type="text"
              id="search"
              name="search"
              placeholder="Search a device name..."
              className="w-full"
            />
          </div>
          <div className="flex min-w-0 max-w-full flex-col gap-1">
            <label htmlFor="bus">Bus</label>
            <select
              id="bus"
              name="bus"
            >
              <option value="">Select Bus</option>
              {busTypes.map((busType) => (
                <option key={busType} value={busType}>
                  {busType}
                </option>
              ))}
            </select>
          </div>
          <div className="flex min-w-0 max-w-full flex-col gap-1">

            <label htmlFor="devType">Type</label>
            <select
              id="devType"
              name="devType"
            >
              <option value="">Select Type</option>
              {deviceTypes.map((deviceType) => (
                <option key={deviceType} value={deviceType}>
                  {deviceType}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 items-center">
            <Button type="submit">
              Search
            </Button>
          </div>
        </form>

      </div>
      <nav aria-labelledby="quick-search-heading" className="mt-4 w-full max-w-4xl text-center text-sm">
        <h2 id="quick-search-heading" className="mb-1 font-semibold">Quick search by device type</h2>
        <ul role="list" className="flex flex-wrap justify-center gap-x-3 gap-y-1">
          {deviceTypes.map((deviceType) => (
            <li key={deviceType}>
              <Link
                href={`/search?devType=${encodeURIComponent(deviceType)}`}
                className="inline-flex min-h-6 min-w-6 items-center justify-center text-link underline"
              >
                {deviceType}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
