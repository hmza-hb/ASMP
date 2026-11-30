import Image from "next/image";
import Link from "next/link";
import { APP_LOGO_SRC } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function AuthBrand({ showName = true }: { showName?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-2.5">
      <Image
        src={APP_LOGO_SRC}
        alt="NUML"
        width={40}
        height={40}
        className="size-10 rounded-full object-cover ring-1 ring-white/25"
        priority
      />
      {showName ? (
        <span className="text-[17px] font-semibold tracking-tight text-white/90">NUML ASMP</span>
      ) : null}
    </div>
  );
}

export function AuthBackLink({
  href,
  label = "Back",
  onClick,
}: {
  href?: string;
  label?: string;
  onClick?: () => void;
}) {
  const className =
    "inline-flex min-h-11 min-w-11 items-center text-[15px] text-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {label}
      </button>
    );
  }
  return (
    <Link href={href ?? "/welcome"} className={className}>
      {label}
    </Link>
  );
}

export function AuthTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.04em] text-white">
      {children}
    </h1>
  );
}

export function AuthLead({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-[16px] leading-relaxed text-white/60">{children}</p>;
}

export function AuthStep({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  return (
    <p className="text-[13px] text-white/45" aria-live="polite">
      Step <span className="text-white/80">{current}</span> of {total}
    </p>
  );
}

export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 px-1 text-[13px] text-white/35" role="separator">
      <span className="h-px flex-1 bg-white/12" />
      or
      <span className="h-px flex-1 bg-white/12" />
    </div>
  );
}

export function AuthButtonPrimary({
  children,
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        "flex h-[52px] min-h-11 w-full items-center justify-center gap-2.5 rounded-full bg-white text-[17px] font-semibold text-black transition-opacity disabled:opacity-40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function AuthButtonSecondary({
  children,
  className,
  href,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: string }) {
  const styles = cn(
    "flex h-[52px] min-h-11 w-full items-center justify-center rounded-full bg-[#2c2c2e] text-[17px] font-semibold text-white transition-opacity active:opacity-90",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={styles}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={styles} {...props}>
      {children}
    </button>
  );
}

export function AuthSubmitButton({
  children,
  pending,
}: {
  children: React.ReactNode;
  pending?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 flex h-[52px] min-h-11 w-full items-center justify-center rounded-full bg-white text-[17px] font-semibold text-black disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function AuthField({
  label,
  children,
  id,
}: {
  label: string;
  children: React.ReactNode;
  id: string;
}) {
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-2 block text-[13px] text-white/70">{label}</span>
      {children}
    </label>
  );
}

export function AuthInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-12 w-full rounded-xl border border-white/10 bg-[#1c1c1e] px-3.5 text-[16px] text-white outline-none placeholder:text-white/30 focus-visible:border-white/40 focus-visible:ring-2 focus-visible:ring-white/20",
        props.className,
      )}
    />
  );
}

export function AuthSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "h-12 w-full rounded-xl border border-white/10 bg-[#1c1c1e] px-3.5 text-[16px] text-white outline-none focus-visible:border-white/40 focus-visible:ring-2 focus-visible:ring-white/20",
        props.className,
      )}
    />
  );
}

export function AuthChoice({
  label,
  hint,
  selected,
  onClick,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "w-full rounded-2xl border px-4 py-4 text-left transition",
        selected
          ? "border-white bg-white/10 ring-2 ring-white/30"
          : "border-white/10 bg-[#1c1c1e] hover:border-white/20",
      )}
    >
      <div className="text-[17px] font-semibold tracking-tight text-white">{label}</div>
      {hint ? <div className="mt-0.5 text-[13px] text-white/50">{hint}</div> : null}
    </button>
  );
}

export function AuthEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#1c1c1e] px-4 py-6 text-[15px] leading-relaxed text-white/55">
      {children}
    </div>
  );
}

export function AuthFooterLink({ children }: { children: React.ReactNode }) {
  return <p className="pb-1 text-center text-[14px] text-white/50">{children}</p>;
}

export function AppCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-[22px] border border-white/10 bg-[#1c1c1e] p-4", className)}>
      {children}
    </div>
  );
}

export function AppPageTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h1
      className={cn(
        "text-[34px] font-bold leading-tight tracking-tight text-white",
        className,
      )}
    >
      {children}
    </h1>
  );
}

export function AppMuted({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[15px] text-white/55", className)}>{children}</p>;
}

export function AppSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-white/45">
      {children}
    </h2>
  );
}

const fieldStyles =
  "h-12 w-full rounded-xl border border-white/10 bg-[#1c1c1e] px-3.5 text-[16px] text-white outline-none placeholder:text-white/30 focus-visible:border-white/40 focus-visible:ring-2 focus-visible:ring-white/20";

export function AppSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <AuthSelect {...props} />;
}

export function AppInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(fieldStyles, props.className)} />;
}

export function AppTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-xl border border-white/10 bg-[#1c1c1e] px-3.5 py-3 text-[16px] text-white outline-none placeholder:text-white/30 focus-visible:border-white/40 focus-visible:ring-2 focus-visible:ring-white/20",
        props.className,
      )}
    />
  );
}

export function AppPill({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        active ? "bg-white text-black" : "border border-white/10 bg-[#1c1c1e] text-white/80",
      )}
    >
      {children}
    </button>
  );
}

export function AppButtonPrimary({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-12 min-h-11 w-full items-center justify-center rounded-full bg-white text-[16px] font-semibold text-black disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function AppButtonDanger({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      className={cn(
        "flex h-14 min-h-11 w-full items-center justify-center rounded-full border border-red/40 bg-[#1c1c1e] text-[17px] font-semibold text-red focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function AppListRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 py-3.5 last:border-b-0">
      <span className="text-[15px] text-white/55">{label}</span>
      <span className="text-right text-[15px] font-medium text-white">{value}</span>
    </div>
  );
}