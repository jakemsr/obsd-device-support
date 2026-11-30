import Link from "next/link";
import { Suspense } from "react";
import SearchFields from "@/app/components/search/SearchFields";
import SearchFieldsSkeleton from "@/app/components/search/SearchFieldsSkeleton";

export default function Home() {

  return (
    <div className="mt-auto flex flex-col items-center justify-center">
      <h1 className="text-xl sm:text-2xl md:text-4xl font-bold mb-8 font-sans">
        OpenBSD Device Support Database
      </h1>
      <p className="mx-4 mb-6 max-w-xl text-center">
        Check OpenBSD support for hardware you own or plan to buy.
        Search by the product name you see on the device, the box, or a store listing.
        <br />
        <Link href="/docs/how_this_works#searching-for-devices" className="text-link hover:underline">
          How to search
        </Link>
      </p>
      <h2 className="text-lg sm:text-xl md:text-2xl mb-4 font-sans">
        Device Name/Bus/Type Search
      </h2>

      <Suspense fallback={<SearchFieldsSkeleton />}>
        <SearchFields />
      </Suspense>

    </div>
  );
}
