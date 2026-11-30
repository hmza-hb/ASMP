/** Tailwind class groups for consistent phone-first layout (430px app width, iOS safe areas). */
export const phoneOuter =
  "h-full max-h-full w-full overflow-hidden md:h-auto md:min-h-full md:overflow-visible md:bg-[#e8e8ed] md:py-5";

export const phoneInner =
  "app-phone relative mx-auto flex h-full min-h-0 w-full flex-col overflow-hidden bg-background md:h-auto md:min-h-[min(860px,calc(100dvh-40px))] md:rounded-[36px] md:shadow-[0_20px_70px_rgba(0,0,0,0.18)]";

export const pagePadX = "page-pad-x";

export const pagePadXLoose = "page-pad-x-loose";

export const touchHeight = "min-h-[var(--space-touch)]";

export const primaryButton =
  "flex min-h-[var(--space-touch)] w-full items-center justify-center rounded-full text-[17px] font-semibold active:scale-[0.99] transition-transform disabled:opacity-40 disabled:active:scale-100";