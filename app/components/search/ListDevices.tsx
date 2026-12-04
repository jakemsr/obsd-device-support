"use client";
import { useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import DeviceListEntry from "@/app/components/search/DeviceListEntry";
import type { DeviceListEntryProps, SearchDeviceInfo } from "@/lib/local-types";

const PAGE_SIZE = 25;
const paginationLinkClass = "rounded px-2 py-1 text-link underline";

interface ListDevicesProps {
  devices: SearchDeviceInfo[];
  search: string;
}

function resultsUrl(params: URLSearchParams) {
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}

export default function ListDevices({ devices, search }: ListDevicesProps) {
  const searchParams = useSearchParams();
  const returnQuery = new URLSearchParams({ fromSearch: searchParams.toString() });
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const excludedBuses = new Set(searchParams.getAll("excludeBus"));
  const excludedDevTypes = new Set(searchParams.getAll("excludeDeviceType"));
  const descending = searchParams.get("sort") === "desc";

  function updateFilter(filter: "excludeBus" | "excludeDeviceType", name: string, checked: boolean) {
    const params = new URLSearchParams(window.location.search);
    if (checked) {
      params.delete(filter, name);
    } else {
      params.append(filter, name);
    }
    resetToFirstPage(params);
  }

  function updateSort(order: string) {
    const params = new URLSearchParams(window.location.search);
    if (order === "desc") {
      params.set("sort", order);
    } else {
      params.delete("sort");
    }
    resetToFirstPage(params);
  }

  function resetToFirstPage(params: URLSearchParams) {
    params.delete("page");
    window.history.replaceState(null, "", resultsUrl(params));
  }

  function pageUrl(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (page === 1) {
      params.delete("page");
    } else {
      params.set("page", String(page));
    }
    return resultsUrl(params);
  }


  const deviceListEntries: DeviceListEntryProps[] = devices.flatMap((device) => {
    const searchTerms = search ? search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean) : [];
    const vendorName = device.vendors?.name ?? "";
    const canonicalName = `${vendorName} ${device.name}`;
    const canonicalFields = [vendorName, device.name].map((field) => field.toLocaleLowerCase());
    const canonicalMatches = searchTerms.every((term) =>
      canonicalFields.some((field) => field.includes(term))
    );

    const matchingOtherNames = device.other_device_names.filter((otherName) =>
      searchTerms.some((term) =>
        (`${otherName.vendor_name !== "" ? otherName.vendor_name + " ": ""}${otherName.device_name}`).toLocaleLowerCase().includes(term))
    );

    const canonicalEntry = {
      id: device.id,
      name: canonicalName,
      bus: device.bus,
      devType: device.drivers?.dev_type ?? "unknown",
      vid: device.bus === "USB" ? device.vendors?.usb_id ?? "" : device.vendors?.pci_id ?? "",
      pid: device.product_id ?? "",
    };

    const alternateEntries = matchingOtherNames.map((otherName) => ({
        name: `${otherName.vendor_name !== "" ? otherName.vendor_name + " ": ""}${otherName.device_name}`,
        id: device.id,
        bus: device.bus,
        devType: device.drivers?.dev_type ?? "unknown",
        vid: device.bus === "USB" ? device.vendors?.usb_id ?? "" : device.vendors?.pci_id ?? "",
        pid: device.product_id ?? "",
      }));

    if (searchTerms.length === 0) {
        return [canonicalEntry, ...alternateEntries];
    }

    return canonicalMatches
      ? [canonicalEntry, ...alternateEntries]
      : alternateEntries.length > 0
        ? alternateEntries
        : [{ ...canonicalEntry, name: canonicalName }];
  });

  const filterGroups = [
    {
      label: "Device type",
      param: "excludeDeviceType",
      names: [...new Set(devices.map((device) => device.drivers?.dev_type ?? "unknown"))],
      excluded: excludedDevTypes,
    },
    {
      label: "Bus",
      param: "excludeBus",
      names: [...new Set(devices.map((device) => device.bus))],
      excluded: excludedBuses,
    },
  ] as const;

  const sortedEntries = deviceListEntries
    .filter(({ bus, devType }) => !excludedBuses.has(bus) && !excludedDevTypes.has(devType))
    .toSorted((a, b) => {
      const order = a.name.localeCompare(b.name, undefined, { numeric: true });
      return descending ? -order : order;
    });

  const total = sortedEntries.length;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageParam = searchParams.get("page") ?? "";
  const requestedPage = /^[1-9]\d*$/.test(pageParam) ? Number(pageParam) : 1;
  const currentPage = Math.min(requestedPage, lastPage);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageEntries = sortedEntries.slice(start, start + PAGE_SIZE);
  const adjacentPages = [
    { page: currentPage - 1, label: "Previous" },
    { page: currentPage, label: `Page ${currentPage} of ${lastPage}` },
    { page: currentPage + 1, label: "Next" },
  ].filter(({ page }) => page >= 1 && page <= lastPage);

  return (
    <div className="search-results flex flex-col gap-4 px-4 py-4 sm:flex-row sm:px-8">
      {devices.length > 0 && (
        <div className="flex shrink-0 flex-col gap-2 sm:w-40">
          <h2 className="font-semibold">Filters</h2>
          {filterGroups.map(({ label, param, names, excluded }) => (
            <fieldset key={param}>
              <legend>{label}</legend>
              {names.toSorted((a, b) => a.localeCompare(b)).map((name) => (
                <label key={name} className="block">
                  <input
                    type="checkbox"
                    checked={!excluded.has(name)}
                    onChange={(event) => updateFilter(param, name, event.target.checked)}
                  />
                  {" "}{name}
                </label>
              ))}
            </fieldset>
          ))}
          <label className="flex flex-col gap-1">
            Sort by device name
            <select
              className="rounded border border-foreground bg-background px-2 py-1"
              value={descending ? "desc" : "asc"}
              onChange={(event) => updateSort(event.target.value)}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </label>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <h2 id="device-search-results" ref={resultsHeading} tabIndex={-1} className="scroll-mt-4 text-lg font-bold">
          Search results
        </h2>
        <p role="status" className="mb-3">
          {total === 0
            ? "No devices matched."
            : `Showing ${start + 1}–${start + pageEntries.length} of ${total} ${total === 1 ? "result" : "results"}.`}
            {total > 0 && <span className="sr-only"> Sorted by device name, {descending ? "descending" : "ascending"}.</span>}
        </p>
        {total > 0 && (
          <table aria-labelledby="device-search-results" className="w-full table-fixed text-left text-sm wrap-anywhere sm:text-base">
            <thead>
              <tr className="border-b border-foreground">
                <th scope="col" className="w-2/5 px-1 py-2 sm:px-2">Name</th>
                <th scope="col" className="w-1/5 px-1 py-2 sm:px-2">VID:PID</th>
                <th scope="col" className="w-[15%] px-1 py-2 sm:px-2">Bus</th>
                <th scope="col" className="px-1 py-2 sm:px-2">Device type</th>
              </tr>
            </thead>
            <tbody>
              {pageEntries.map((info, index) => (
                <DeviceListEntry
                  key={start + index}
                  {...info}
                  href={`/device/${info.id}?${returnQuery}`}
                />
              ))}
            </tbody>
          </table>
        )}
        {lastPage > 1 && (
          <nav aria-label="Search results pages" className="mt-4 flex flex-wrap items-center gap-2">
            {adjacentPages.map(({ page, label }) => {
              if (page === currentPage) {
                return <span key={page} aria-current="page">{label}</span>;
              }

              const href = pageUrl(page);
              return (
                <Link
                  key={page}
                  href={href}
                  prefetch={false}
                  className={paginationLinkClass}
                  onNavigate={(event) => {
                    event.preventDefault();
                    window.history.pushState(null, "", href);
                    resultsHeading.current?.focus();
                  }}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
