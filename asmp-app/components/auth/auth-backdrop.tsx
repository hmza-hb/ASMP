export function AuthBackdrop({ subtle = false }: { subtle?: boolean }) {
  const fade = subtle ? "opacity-60" : "opacity-100";
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-black ${fade}`}
    >
      <div
        className="welcome-blob-a absolute -left-[30%] -top-[28%] h-[72%] w-[95%] rounded-[100%] opacity-[0.95]"
        style={{
          background:
            "radial-gradient(ellipse at 30% 40%, #c084fc 0%, #a855f7 28%, #6d28d9 52%, transparent 72%)",
          filter: "blur(2px)",
        }}
      />
      <div
        className="welcome-blob-b absolute -right-[25%] top-[8%] h-[55%] w-[80%] rounded-[100%] opacity-90"
        style={{
          background:
            "radial-gradient(ellipse at 70% 35%, #7c3aed 0%, #4c1d95 45%, #1e1b4b 70%, transparent 85%)",
        }}
      />
      <div
        className="welcome-blob-c absolute left-[5%] top-[22%] h-[38%] w-[70%] rounded-[100%] opacity-80"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, #312e81 0%, #1e1b4b 50%, transparent 75%)",
          filter: "blur(8px)",
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[55%]"
        style={{
          background:
            "linear-gradient(180deg, rgba(88, 28, 135, 0.35) 0%, rgba(0, 0, 0, 0) 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[45%]"
        style={{
          background: "linear-gradient(0deg, #000000 0%, rgba(0, 0, 0, 0) 100%)",
        }}
      />
    </div>
  );
}