import Link from "next/link";


export default function Page() {
  return (
    <div className="min-h-svh flex flex-col gap-2 p-4">
      <h1 className="text-center text-xl sm:text-2xl md:text-4xl font-bold font-sans">
        How this works
      </h1>
      <p>
        The OpenBSD Device Support Database helps you check whether hardware
        you own or are thinking of buying is supported by OpenBSD. Search using
        the name you see on the device, its packaging, or a retailer’s listing.
      </p>
      <p>
        A device may report a generic name, and products sold under different
        names can share the same hardware identifiers. The database connects
        known retail and rebranded product names to device records from the
        OpenBSD source tree. Use the bus, vendor ID, and product ID to confirm
        a match, and follow the driver manual link for support details.
        If a device is missing from the database, it may still work with OpenBSD.
      </p>
      <p>
        You can submit device information for editors to verify. The database
        also provides an API for lookup by hardware identifiers. The companion
        utility <code>hwinspect</code> uses it to look up hardware detected on a
        running OpenBSD system.
      </p>
      <h2 id="searching-for-devices" className="text-center text-lg sm:text-xl md:text-3xl font-bold font-sans mt-4">
        Searching for devices
      </h2>
      <ol className="list-decimal space-y-2 pl-6">
        <li>
          On the <Link href="/" className="text-link hover:underline">homepage</Link>,
          enter part of a vendor or device name in <strong>Device name</strong>. The search
          also checks alternate names and ignores capitalization.
        </li>
        <li>
          Optionally select a <strong>Bus</strong> (how the device connects, such as USB)
          or a <strong>Type</strong> (what the device does). You can use either filter
          on its own or combine them.
        </li>
        <li>
          Select <strong>Search</strong>. Leave <strong>Device name</strong> blank to browse
          by bus or type. Leave all three fields blank to see all devices.
        </li>
      </ol>
      <p>
        A <strong>Quick Search</strong> link shows all devices of that type across
        all buses.
      </p>
      <h2 id="search-results" className="text-center text-lg sm:text-xl md:text-3xl font-bold font-sans mt-4">
        Reading, filtering, and sorting search results
      </h2>
      <p>
        The heading shows the search you ran. Above the table, the results summary
        shows the range on the current page and the total after filtering. Each page
        shows up to 25 results. Use <strong>Previous</strong> and <strong>Next</strong>{" "}
        below the table to move between pages. You can <Link href="/search" className="text-link hover:underline">
          browse the full list
        </Link> to see these controls with every available bus and device type.
      </p>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          <strong>Name</strong> shows the vendor and device name or an alternate
          product name that matched your search. Multiple names can lead to the
          same device record.
        </li>
        <li>
          <strong>VID:PID</strong> shows the vendor ID followed by the product ID.
          Compare both IDs and the bus with your hardware to confirm a match.
        </li>
        <li><strong>Bus</strong> shows how the device connects, such as PCI or USB.</li>
        <li><strong>Device Type</strong> shows what the device does. For example, Ethernet devices appear under <code>network/wired</code>.</li>
      </ul>
      <p>
        Select a device name to open its record and see its support status, known
        issues, and other product names. When a driver is listed, its name links
        to the OpenBSD manual page. Use <strong>Back to search results</strong>{" "}
        to return to the same page with your filters and sort order.
      </p>
      <p>
        The <strong>Filters</strong> panel lists the device types and buses
        found in your search results. All checkboxes start selected. Uncheck
        a value to hide its rows, or check it again to bring them back. You
        can keep several values selected in each group. A row stays visible
        when both its bus and its device type are selected.
      </p>
      <p>
        Use <strong>Sort by device name</strong> below the filters to choose
        <strong> Ascending</strong> (the default) or <strong>Descending</strong>{" "}
        for reverse order. Numbers in names are ordered by value, so
        Model 2 comes before Model 10 in ascending order. Changing a filter
        or the sort order returns you to the first page.
      </p>
      <p>
        If the page says <strong>No devices matched</strong>, reselect any
        values you hid. To search outside the current results, return to the
        homepage and change the original search fields.
      </p>
      <h2 id="device-details" className="text-center text-lg sm:text-xl md:text-3xl font-bold font-sans mt-4">
        Reading a device page
      </h2>
      <p>
        For example, <Link href="/device/1885" className="text-link hover:underline">
          the 3Com 3c450 listing
        </Link> shows a PCI device with vendor ID <code>0x10b7</code> and
        product ID <code>0x4500</code>. Its <strong>Driver</strong> link opens
        the OpenBSD manual page for <code>xl</code>.
      </p>
      <h3 className="text-lg font-bold mt-2">Support Status</h3>
      <p>The status summarizes what the database currently knows about OpenBSD support.</p>
      <ul className="list-disc space-y-2 pl-6">
        <li><strong>Supported</strong> means the device is listed as working with OpenBSD.</li>
        <li><strong>Partially Supported</strong> means some device functions work, while others have limitations or are unsupported.</li>
        <li><strong>Likely Supported</strong> means the available information suggests the device works, but support remains uncertain.</li>
        <li><strong>Unsupported</strong> means the device is listed as unsupported by OpenBSD.</li>
        <li><strong>Unknown</strong> means the database has too little information to judge support.</li>
      </ul>
      <h3 className="text-lg font-bold mt-2">Known Issues</h3>
      <p>
        This section shows issues users reported through this website that
        have been added to the device record. <strong>No known issues</strong>{" "}
        means the record has no such reports listed. For limitations documented
        by OpenBSD, follow the <strong>Driver</strong> link to the manual page.
      </p>
      <h3 className="text-lg font-bold mt-2">Products using this VID/PID</h3>
      <p>
        This section lists other products known to use the same vendor ID and
        product ID on the same bus. These can include retail or rebranded
        products sold under a different name. <strong>No known other names</strong>{" "}
        means the database currently has no alternate product names for this record.
      </p>
      <h2 id="creating-an-account" className="text-center text-lg sm:text-xl md:text-3xl font-bold font-sans mt-4">
        Creating an account
      </h2>
      <p>
        You can search and browse the database without signing in. Create an
        account to submit reports about how devices work with OpenBSD.
      </p>
      <ol className="list-decimal space-y-2 pl-6">
        <li>
          Select <strong>Login</strong> at the top of the page, then select
          {" "}<strong>Don&apos;t have an account? Sign Up</strong>.
        </li>
        <li>
          Enter your first name, last name, email address, and password,
          then select <strong>Sign Up</strong>.
        </li>
        <li>
          Open the verification email and follow its link to verify
          your address. You can then sign in with your email and password.
        </li>
      </ol>
      <p>You can also select <strong>Sign In with GitHub</strong> in the login dialog.</p>
      <h3 className="text-lg font-bold mt-2" id="report">What you can report</h3>
      <ul className="list-disc space-y-2 pl-6">
        <li>Whether a device is supported or unsupported by OpenBSD.</li>
        <li>Issues you encountered when using a device with OpenBSD.</li>
        <li>Other products that use the same vendor ID and product ID on the same bus.</li>
        <li>Devices that are missing from the database.</li>
      </ul>
      <p>
        Once signed in, open an existing device and select
        {" "}<strong>Submit Report for Device</strong> to start with its details.
        For a device that is missing from the database, open the
        {" "}<Link href="/dashboard" className="text-link hover:underline">Dashboard</Link>
        {" "}and select <strong>submit report</strong>. Editors review submitted
        reports before adding their information to the database.
      </p>
      <h3 id="managing-your-reports" className="text-lg font-bold mt-2">
        Viewing, editing, and withdrawing your reports
      </h3>
      <p>
        After signing in, select <strong>view reports</strong> from your Dashboard
        to open <Link href="/reports" className="text-link hover:underline">Your Reports</Link>.
        The list shows each report&apos;s status. Select a <strong>Report ID</strong>{" "}
        to see the report and its <strong>Reviews</strong> section.
      </p>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          <strong>Check a review.</strong> The Reviews section shows when an
          editor started a review and any notes they added. A <strong>Completed At</strong>{" "}
          date means that review is finished. If no editor has started a review,
          you&apos;ll see <strong>No reviews yet.</strong>
        </li>
        <li>
          <strong>Edit a report.</strong> While your report is <strong>pending</strong>,
          open it and select <strong>Edit Report</strong>. Update the relevant
          fields and save your changes using the controls in that section.
        </li>
        <li>
          <strong>Withdraw a report.</strong> Open your pending report and select
          {" "}<strong>Edit Report</strong>. Set <strong>Status</strong> to <strong>withdrawn</strong>,
          enter a reason if you want to, then select <strong>Update Status or Reason</strong>.
          To view withdrawn reports later, check <strong>withdrawn</strong> under
          {" "}<strong>Show</strong> on Your Reports.
        </li>
      </ul>
      <h2 className="text-center text-lg sm:text-xl md:text-3xl font-bold font-sans mt-4">
        Information sources
      </h2>
      <p>
        This database is a collection of information about devices and
        their support in OpenBSD. The database was originally populated
        with data from the OpenBSD source code, specifically the device
        drivers and their associated information.
      </p>
      <p>
        Since the initial population came directly from the source code,
        most of the devices listed in this database are assumed to be at
        least partially supported by OpenBSD. The support status for these
        devices is listed as <strong>likely supported.</strong> The exact
        support may vary. More information about OpenBSD driver support
        can be found in the manual pages for the drivers, which are linked
        in the <strong>Driver</strong> listing.
      </p>
      <p>
        The devices listed in this database in a secondary role, that
        is, <strong>Products using this VID/PID</strong>, are taken from sources outside of the
        OpenBSD source code. Currently, the main source of this information
        is <Link href="https://wikidevi.wi-cat.ru/" target="_blank" rel="noopener noreferrer" className="text-link hover:underline">wikidevi.wi-cat.ru</Link>.
        These devices are reported to have the same bus, vendor and device IDs
        as the primary device, and as such, the listed driver will most
        likely match on these devices.
      </p>
      <h2 className="text-center text-lg sm:text-xl md:text-3xl font-bold font-sans mt-4">
        Future plans
      </h2>
      <p>
        The current plan is to add all USB and PCI drivers to the database, and all devices
        that are listed in <Link href="https://cvsweb.openbsd.org/log/src/sys/dev/usb/usbdevs" target="_blank" rel="noopener noreferrer" className="text-link hover:underline">usbdevs</Link>&nbsp;
        and <Link href="https://cvsweb.openbsd.org/log/src/sys/dev/pci/pcidevs" target="_blank" rel="noopener noreferrer" className="text-link hover:underline">pcidevs</Link>.
        The database will be updated as new drivers
        are added to OpenBSD, and as new devices are added to usbdevs and pcidevs.
        A shortfall of this approach is that devices that are supported by drivers
        that match on functional classes (for example, USB audio devices) are not currently
        included in the database. This is an area where
        {" "}<Link href="#report" className="text-link hover:underline">user reports</Link>
        {" "}can help.
      </p>
      <p>
        In addition to adding devices that are not yet listed, the plan is to add more
        information about the devices that are listed. Specifically, this will include
        information about any known issues with specific devices. This information can
        come from user submissions, which editors review before adding to the
        database.
      </p>
      <p>
        The plan is to also list devices that are NOT supported by OpenBSD. This
        will be useful for people who are looking for information about devices that they own,
        and want to know if they are supported by OpenBSD. This will also be useful for people
        who are looking for information about devices that they are considering purchasing,
        and want to know if they are supported by OpenBSD. It may also serve as inspiration
        to developers looking for projects to work on.
      </p>
    </div>
  );
}
