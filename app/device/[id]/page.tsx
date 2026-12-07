import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LinkButton } from "@/app/components/Button";
import BackToSearch from "@/app/components/device/BackToSearch";
import DeviceCard from "@/app/components/device/DeviceCard";
import { getCurrentUser } from "@/lib/check-user-auth";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fromSearch?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Device ${id} | OpenBSD Device Support Database` };
}

export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;

  const { fromSearch } = await searchParams;
  const query = typeof fromSearch === "string" ? new URLSearchParams(fromSearch).toString() : "";
  const searchHref = query ? `/search?${query}` : "/search";
  const currentUser = await getCurrentUser();

  return (
    <main id="main-content" tabIndex={-1} className="px-4 py-4 sm:px-8">
      <h1 className="mb-4 wrap-anywhere text-center text-2xl font-bold">
        Device {id}
      </h1>
      <BackToSearch href={searchHref} />
      <Suspense fallback={<p role="status">Loading device information…</p>}>
        <DeviceCard id={id} />
      </Suspense>

      {currentUser && (
        <Link
          href={`/reports/submit?deviceId=${id}`}
          className="mt-4 inline-block"
        >
          <LinkButton>Submit Report for Device {id}</LinkButton>
        </Link>
      )}

    </main>
  );
}
