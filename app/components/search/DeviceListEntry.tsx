import Link from "next/link";
import type { DeviceListEntryProps } from "@/lib/local-types";

export default function DeviceListEntry({ name, bus, devType, vid, pid, href }: DeviceListEntryProps & { href: string }) {
  const cellClass = "px-1 py-2 align-top sm:px-2";

  return (
    <tr className="border-b border-foreground">
      <th scope="row" className={`${cellClass} font-normal`}>
        <Link href={href} className="text-link underline focus-visible:outline-2 focus-visible:outline-offset-2">
          {name}
        </Link>
      </th>
      <td className={cellClass}>{vid}:{pid}</td>
      <td className={cellClass}>{bus}</td>
      <td className={cellClass}>{devType}</td>
    </tr>
  );
}
