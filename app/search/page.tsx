import { Suspense } from "react";
import SearchDevices from "@/app/components/search/SearchDevices";


export default async function Search({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const filters = await searchParams;

  // make all searchParams strings
  const search = typeof filters.search === "string" ? filters.search : "";
  const bus = typeof filters.bus === "string" ? filters.bus : "";
  const devType = typeof filters.devType === "string" ? filters.devType : "";

  return (
    <>
      <div className="text-center text-lg md:text-2xl font-bold mx-4 mt-4">
        Listing
        {bus && bus !== "" ? ` ${bus}` : ""}
        {!bus && !devType ? " all" : ""}
        &nbsp;devices
        {devType && devType !== "" ? ` of type ${devType}` : ""}
        {search && search !== "" ? ` matching "${search}"` : ""}
      </div>

      <Suspense fallback={<div className="flex items-center justify-center font-bold m-8">Loading devices...</div>}>
        <SearchDevices search={search} bus={bus} devType={devType} />
      </Suspense>
    </>
  );
}
