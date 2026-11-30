export function IphoneWallpaperBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background:
          "linear-gradient(165deg, #120018 0%, #050008 35%, #000000 65%, #000000 100%)",
      }}
    >
      <div
        className="welcome-blob-a absolute -left-[35%] -top-[32%] h-[78%] w-[100%] rounded-[100%]"
        style={{
          background:
            "radial-gradient(ellipse at 35% 42%, #d8b4fe 0%, #a855f7 22%, #7e22ce 42%, #581c87 58%, transparent 78%)",
          filter: "blur(52px)",
          opacity: 0.85,
        }}
      />
      <div
        className="welcome-blob-b absolute -right-[38%] top-[2%] h-[70%] w-[92%] rounded-[100%]"
        style={{
          background:
            "radial-gradient(ellipse at 65% 38%, #c084fc 0%, #9333ea 28%, #6b21a8 48%, #4c1d95 62%, transparent 80%)",
          filter: "blur(52px)",
          opacity: 0.8,
        }}
      />
      <div
        className="welcome-blob-a absolute -left-[10%] top-[18%] h-[32%] w-[85%] rounded-[100%] opacity-50"
        style={{
          background:
            "linear-gradient(105deg, transparent 0%, rgba(168, 85, 247, 0.55) 45%, rgba(126, 34, 206, 0.35) 60%, transparent 85%)",
          filter: "blur(40px)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[50%]"
        style={{
          background: "linear-gradient(0deg, #000000 0%, rgba(0, 0, 0, 0) 100%)",
        }}
      />
    </div>
  );
}