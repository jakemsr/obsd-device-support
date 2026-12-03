"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";

const links = [
  { label: "Home", href: "/" },
  { label: "Dashboard", href: "/dashboard" },
];

export default function NavDropDown() {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownId = useId();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!navRef.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label="Primary"
      className="relative flex h-full items-center"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          triggerRef.current?.focus();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={dropdownId}
        className="flex min-h-9 items-center text-link hover:underline"
      >
        Navigation
        <svg
          aria-hidden="true"
          className={`ml-1.5 h-4 w-4 duration-200 motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div id={dropdownId} hidden={!open} className="absolute top-full left-0 z-50 mt-1 rounded-md border bg-background py-1 shadow-lg">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            onClick={() => {
              triggerRef.current?.focus();
              setOpen(false);
            }}
            className="block px-4 py-2 text-sm text-link underline"
          >
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
