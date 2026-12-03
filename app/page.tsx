import Link from "next/link";
import { Suspense } from "react";
import SearchFields from "@/app/components/search/SearchFields";
import SearchFieldsSkeleton from "@/app/components/search/SearchFieldsSkeleton";

export default function Home() {

  return (
    <main id="homepage-main" tabIndex={-1} className="mt-auto flex min-w-0 flex-col items-center justify-center px-4">
      <h1 className="text-xl sm:text-2xl md:text-4xl font-bold mb-8 text-center font-sans">
        OpenBSD Device Support Database
      </h1>
      <p className="mb-6 max-w-xl text-center">
        Check OpenBSD support for hardware you own or plan to buy.
        Search by the product name you see on the device, the box, or a store listing.
        <br />
        <Link href="/docs/how_this_works#searching-for-devices" className="inline-flex min-h-6 items-center text-link underline">
          How to search
        </Link>
      </p>
      <h2 id="device-search-heading" className="text-lg sm:text-xl md:text-2xl mb-4 text-center font-sans">
        Search for devices
      </h2>

      <Suspense fallback={<SearchFieldsSkeleton />}>
        <SearchFields />
      </Suspense>

    </main>
  );
}
