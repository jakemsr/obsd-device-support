import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-auto grid w-full grid-cols-3 gap-2 px-4 py-4 text-sm sm:px-8 sm:text-base">
      <div className="flex flex-wrap items-center justify-start">
        <span>
          &copy; {new Date().getFullYear()}&nbsp;
        </span>
        <Link
          href="mailto:jake@jakemsr.dev"
          className="inline-flex min-h-6 items-center text-link underline"
        >
          Jacob Meuser
        </Link>
      </div>
      <div className="flex items-center justify-center">
        <Link
          href="/docs/how_this_works"
          className="inline-flex min-h-6 items-center text-link underline"
        >
          How this works
        </Link>
      </div>
      <div className="flex items-center justify-end">
        <Link
          href="https://github.com/jakemsr/obsd-device-support"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-6 items-center text-link underline"
        >
          GitHub repo
        </Link>
      </div>
    </footer>
  )
}
