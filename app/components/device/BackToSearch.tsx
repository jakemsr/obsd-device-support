"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

type WindowWithNavigation = Window & {
  navigation?: {
    currentEntry: { index: number } | null;
    entries(): { url: string | null }[];
  };
};

export default function BackToSearch({ href }: { href: string }) {
  const router = useRouter();

  return (
    <Link
      href={href}
      prefetch={false}
      className="mb-4 inline-flex min-h-9 items-center gap-1 text-link underline"
      onNavigate={(event) => {
        const navigation = (window as WindowWithNavigation).navigation;
        const index = navigation?.currentEntry?.index ?? -1;
        const previous = navigation?.entries()[index - 1]?.url;
        if (!previous) return;

        const previousUrl = new URL(previous);
        const searchUrl = new URL(href, window.location.origin);
        if (
          previousUrl.origin === searchUrl.origin &&
          previousUrl.pathname === searchUrl.pathname &&
          previousUrl.searchParams.toString() === searchUrl.searchParams.toString()
        ) {
          event.preventDefault();
          router.back();
        }
      }}
    >
      <span aria-hidden="true">&larr;</span> Back to search results
    </Link>
  );
}
