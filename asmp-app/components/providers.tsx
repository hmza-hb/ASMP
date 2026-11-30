"use client";

import { Toaster } from "sonner";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          className: "!rounded-2xl !shadow-lg !border-0 !text-[15px]",
        }}
      />
    </>
  );
}
