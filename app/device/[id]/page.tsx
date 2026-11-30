import { Suspense } from "react";
import Link from "next/link";
import BackToSearch from "@/app/components/device/BackToSearch";
import DeviceCard from "@/app/components/device/DeviceCard";
import { LinkButton } from "@/app/components/Button";
import { getCurrentUser } from "@/lib/check-user-auth";


export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fromSearch?: string | string[] }>;
}) {
  const { id } = await params;

  const { fromSearch } = await searchParams;
  const query = typeof fromSearch === "string" ? new URLSearchParams(fromSearch).toString() : "";
  const searchHref = query ? `/search?${query}` : "/search";
  const currentUser = await getCurrentUser();

  return (
    <div className="px-4 py-4 sm:px-8">
      <div>
        <h1 className="text-2xl font-bold text-center mb-4">
          Device {id}
        </h1>
      </div>
      <BackToSearch href={searchHref} />
      <Suspense fallback={<div>Loading device information...</div>}>
        <DeviceCard id={id} />
      </Suspense>

      {currentUser && (
      <div className="w-fit mt-4">
        <Link href={`/reports/submit?deviceId=${id}`}>
          <LinkButton>
            Submit Report for Device {id}
          </LinkButton>
        </Link>
      </div>
      )}

    </div>
  );
}
