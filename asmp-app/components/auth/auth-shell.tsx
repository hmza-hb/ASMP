import { AuthBackdrop } from "@/components/auth/auth-backdrop";

export function AuthShell({
  children,
  footer,
  subtleBackdrop = false,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  subtleBackdrop?: boolean;
}) {
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-black text-white">
      <AuthBackdrop subtle={subtleBackdrop} />
      <div className="safe-top relative flex min-h-dvh flex-col px-6 pb-[max(32px,env(safe-area-inset-bottom))] pt-6">
        {children}
        {footer}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-black md:py-5">
      <div className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden bg-black text-white md:min-h-[min(860px,calc(100dvh-40px))] md:rounded-[36px] md:shadow-[0_20px_70px_rgba(0,0,0,0.35)]">
        <AuthBackdrop subtle />
        <main
          id="main-content"
          className="safe-top relative min-h-dvh scroll-pt-4 px-5 pb-28 pt-4 md:min-h-[min(860px,calc(100dvh-40px))]"
        >
          {children}
        </main>
      </div>
    </div>
  );
}