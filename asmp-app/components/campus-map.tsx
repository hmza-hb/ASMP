const BUILDINGS = [
  { id: "academic", label: "Academic Block", x: 38, y: 78, w: 140, h: 88 },
  { id: "cs", label: "CS / Labs", x: 200, y: 64, w: 118, h: 70 },
  { id: "library", label: "Library", x: 78, y: 190, w: 100, h: 62 },
  { id: "admin", label: "Admin", x: 210, y: 176, w: 92, h: 56 },
  { id: "cafe", label: "Cafeteria", x: 48, y: 292, w: 110, h: 52 },
  { id: "auditorium", label: "Auditorium", x: 188, y: 270, w: 132, h: 70 },
  { id: "ground", label: "Ground", x: 48, y: 370, w: 272, h: 86 },
] as const;

export function CampusMap({
  highlight,
}: {
  highlight?: string | null;
}) {
  const active = (highlight ?? "").toLowerCase();
  return (
    <div className="overflow-hidden rounded-[28px] bg-[#e7f0e4] ring-1 ring-black/5">
      <svg viewBox="0 0 360 490" className="h-auto w-full" role="img" aria-label="NUML campus map">
        <rect width="360" height="490" fill="#d7e6d2" />
        <path d="M20 40h320v430H20z" fill="#cfe0c9" />
        <path d="M24 210h312" stroke="#b7c9b1" strokeWidth="18" />
        <path d="M170 48v400" stroke="#b7c9b1" strokeWidth="14" />
        <circle cx="176" cy="218" r="22" fill="#c5d8bf" />
        <text x="176" y="24" textAnchor="middle" fontSize="12" fill="#3d4d3a" fontFamily="system-ui">
          NUML campus
        </text>
        {BUILDINGS.map((building) => {
          const on =
            active.length > 0 &&
            (building.label.toLowerCase().includes(active) ||
              building.id.includes(active) ||
              active.includes(building.id));
          return (
            <g key={building.id}>
              <rect
                x={building.x}
                y={building.y}
                width={building.w}
                height={building.h}
                rx="16"
                fill={on ? "#007AFF" : "#f7faf6"}
                stroke={on ? "#0055c4" : "#8aa184"}
              />
              <text
                x={building.x + building.w / 2}
                y={building.y + building.h / 2 + 4}
                textAnchor="middle"
                fontSize="11"
                fontFamily="system-ui"
                fill={on ? "white" : "#243022"}
              >
                {building.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function matchBuilding(name?: string | null) {
  if (!name) return null;
  const value = name.toLowerCase();
  if (value.includes("lab") || value.includes("cs") || value.includes("computer")) return "cs";
  if (value.includes("lib")) return "library";
  if (value.includes("admin")) return "admin";
  if (value.includes("caf") || value.includes("canteen")) return "cafe";
  if (value.includes("audit")) return "auditorium";
  if (value.includes("ground") || value.includes("play")) return "ground";
  return "academic";
}
