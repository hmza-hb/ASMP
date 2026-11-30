import type { ReactNode } from "react";
import { NumlMark } from "@/components/app/logo";

export function JoinShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 sm:pt-10">
        <header className="flex flex-col items-center text-center sm:items-start sm:text-left">
          <NumlMark />
          <h1 className="mt-5 text-[22px] font-medium leading-tight tracking-tight sm:mt-6 sm:text-[26px]">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-prose text-[14px] leading-6 text-muted-foreground sm:text-[15px]">
              {description}
            </p>
          ) : null}
        </header>
        <main className="mt-6 flex flex-1 flex-col sm:mt-8">{children}</main>
      </div>
    </div>
  );
}