"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

function chromeColor(pathname: string) {
  if (
    pathname === "/home" ||
    pathname.startsWith("/home/") ||
    pathname.startsWith("/welcome") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/auth")
  ) {
    return "#141416";
  }
  return "#F2F2F7";
}

/** Match the system status/nav bars to the current screen so standalone PWA has no white strips. */
export function PwaChrome() {
  const pathname = usePathname();
  const color = chromeColor(pathname);

  useLayoutEffect(() => {
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute("content", color);
    });
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
  }, [color]);

  return null;
}
