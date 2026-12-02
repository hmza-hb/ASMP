export type FloorId = "ground" | "mezzanine" | "languages" | "first" | "second" | "third";

export type MapRoomKind = "classroom" | "lab" | "office" | "amenity";

export type MapRoom = {
  id: string;
  label: string;
  aliases: string[];
  kind: MapRoomKind;
  capacity?: number;
  /** Percent of the floor image (left, top, width, height). */
  box: { x: number; y: number; w: number; h: number };
};

export type FloorPlan = {
  id: FloorId;
  chip: string;
  title: string;
  blurb: string;
  src: string;
  rooms: MapRoom[];
};

function room(
  id: string,
  label: string,
  kind: MapRoomKind,
  box: MapRoom["box"],
  extra?: { aliases?: string[]; capacity?: number },
): MapRoom {
  const numberAlias = label.match(/^\d+/)?.[0];
  const aliases = new Set(
    [label, ...(extra?.aliases ?? []), ...(numberAlias && kind !== "amenity" ? [numberAlias] : [])].map(
      (value) => normalizeQuery(value),
    ),
  );
  return {
    id,
    label,
    kind,
    box,
    capacity: extra?.capacity,
    aliases: [...aliases],
  };
}

export const CAMPUS_FLOORS: FloorPlan[] = [
  {
    id: "ground",
    chip: "G",
    title: "Ground",
    blurb: "Cafe, reception, CS Lab-3, room 2",
    src: "/maps/ground.png",
    rooms: [
      room("ground-cafe", "Cafe", "amenity", { x: 43, y: 14, w: 28, h: 14 }, { aliases: ["cafeteria", "canteen"] }),
      room("ground-hod-ms", "HoD MS", "office", { x: 14, y: 45, w: 13, h: 12 }, { aliases: ["hod ms", "head ms"] }),
      room("ground-reception", "Reception", "office", { x: 42, y: 39, w: 18, h: 12 }),
      room("ground-2", "2", "classroom", { x: 42, y: 51, w: 18, h: 13 }, { aliases: ["cr-2", "room 2"], capacity: 20 }),
      room("ground-store", "Store", "amenity", { x: 42, y: 64, w: 18, h: 12 }, { aliases: ["store kindof"] }),
      room("ground-male-staff", "Male staffroom", "office", { x: 42, y: 76, w: 18, h: 16 }),
      room("ground-cs-lab-3", "CS Lab-3", "lab", { x: 72, y: 28, w: 27, h: 38 }, { aliases: ["cs lab 3", "lab 3", "computer lab 3"], capacity: 50 }),
      room("ground-female-staff", "Female staffroom", "office", { x: 72, y: 66, w: 22, h: 26 }),
    ],
  },
  {
    id: "mezzanine",
    chip: "M",
    title: "Mezzanine",
    blurb: "Rooms 3–8",
    src: "/maps/mezzanine.png",
    rooms: [
      room("mezz-3", "3", "classroom", { x: 24, y: 24, w: 24, h: 18 }, { aliases: ["cr-3", "room 3"], capacity: 25 }),
      room("mezz-4", "4", "classroom", { x: 48, y: 24, w: 24, h: 18 }, { aliases: ["cr-4", "room 4"], capacity: 25 }),
      room("mezz-store", "Store", "amenity", { x: 5, y: 40, w: 18, h: 14 }),
      room("mezz-5", "5", "classroom", { x: 72, y: 42, w: 26, h: 16 }, { aliases: ["cr-5", "room 5"], capacity: 15 }),
      room("mezz-6", "6", "classroom", { x: 72, y: 58, w: 26, h: 18 }, { aliases: ["cr-6", "room 6"], capacity: 15 }),
      room("mezz-8", "8", "classroom", { x: 26, y: 58, w: 24, h: 18 }, { aliases: ["cr-8", "room 8"], capacity: 30 }),
      room("mezz-7", "7", "classroom", { x: 44, y: 76, w: 26, h: 20 }, { aliases: ["cr-7", "room 7"], capacity: 40 }),
    ],
  },
  {
    id: "languages",
    chip: "Lang",
    title: "Languages",
    blurb: "English & Psychology · rooms 9–16",
    src: "/maps/languages.png",
    rooms: [
      room("lang-12", "12", "classroom", { x: 24, y: 2, w: 16, h: 12 }, { aliases: ["cr-12", "room 12"], capacity: 20 }),
      room("lang-11", "11", "classroom", { x: 40, y: 2, w: 16, h: 12 }, { aliases: ["cr-11", "room 11"], capacity: 20 }),
      room("lang-hod-english", "Head of Dept English", "office", { x: 56, y: 2, w: 18, h: 12 }, { aliases: ["hod english", "head english"] }),
      room("lang-9", "9", "classroom", { x: 78, y: 12, w: 20, h: 12 }, { aliases: ["cr-9", "room 9"], capacity: 20 }),
      room("lang-hod-languages", "HoD Languages", "office", { x: 78, y: 24, w: 20, h: 12 }, { aliases: ["hod languages"] }),
      room("lang-hod-psych", "Head Psychology", "office", { x: 78, y: 36, w: 20, h: 12 }, { aliases: ["hod psychology", "head psychology"] }),
      room("lang-13", "13", "classroom", { x: 78, y: 48, w: 20, h: 11 }, { aliases: ["cr-13", "room 13"], capacity: 30 }),
      room("lang-14", "14", "classroom", { x: 78, y: 59, w: 20, h: 10 }, { aliases: ["cr-14", "room 14"], capacity: 30 }),
      room("lang-15", "15", "classroom", { x: 78, y: 69, w: 20, h: 11 }, { aliases: ["cr-15", "room 15"], capacity: 25 }),
      room("lang-staff", "Staffroom", "office", { x: 78, y: 80, w: 20, h: 16 }),
      room("lang-lift", "Lift", "amenity", { x: 18, y: 50, w: 16, h: 14 }, { aliases: ["elevator"] }),
      room("lang-english-reception", "English dept reception", "office", { x: 40, y: 50, w: 28, h: 14 }, { aliases: ["english dept", "reception english"] }),
      room("lang-rd", "Rd Office", "office", { x: 42, y: 68, w: 28, h: 16 }, { aliases: ["rd office"] }),
      room("lang-16", "16", "classroom", { x: 52, y: 84, w: 18, h: 13 }, { aliases: ["cr-16", "room 16"], capacity: 25 }),
    ],
  },
  {
    id: "first",
    chip: "1",
    title: "1st floor",
    blurb: "Rooms 17–22 · HoD M&CS",
    src: "/maps/first.png",
    rooms: [
      room("first-19", "19", "classroom", { x: 61, y: 3, w: 14, h: 18 }, { aliases: ["cr-19", "room 19"], capacity: 25 }),
      room("first-20", "20", "classroom", { x: 50, y: 20, w: 14, h: 22 }, { aliases: ["cr-20", "room 20"], capacity: 25 }),
      room("first-18", "18", "classroom", { x: 74, y: 20, w: 14, h: 16 }, { aliases: ["cr-18", "room 18"], capacity: 25 }),
      room("first-17", "17", "classroom", { x: 74, y: 36, w: 14, h: 16 }, { aliases: ["cr-17", "room 17"], capacity: 25 }),
      room("first-hod-mcs", "HoD M&CS", "office", { x: 74, y: 52, w: 11, h: 14 }, { aliases: ["hod m&cs", "hod mcs"] }),
      room("first-female-staff", "Female staffroom", "office", { x: 85, y: 52, w: 13, h: 14 }),
      room("first-lift", "Lift", "amenity", { x: 16, y: 40, w: 14, h: 20 }, { aliases: ["elevator"] }),
      room("first-22", "22", "classroom", { x: 30, y: 40, w: 14, h: 20 }, { aliases: ["cr-22", "room 22"], capacity: 25 }),
      room("first-21", "21", "classroom", { x: 44, y: 40, w: 20, h: 20 }, { aliases: ["cr-21", "room 21"], capacity: 25 }),
      room("first-female-wr", "Female WR", "amenity", { x: 1, y: 73, w: 16, h: 24 }, { aliases: ["female washroom", "ladies"] }),
      room("first-male-wr", "Male WR", "amenity", { x: 20, y: 73, w: 16, h: 24 }, { aliases: ["male washroom", "gents"] }),
      room("first-printer", "Printer", "amenity", { x: 38, y: 73, w: 16, h: 24 }),
    ],
  },
  {
    id: "second",
    chip: "2",
    title: "2nd floor",
    blurb: "Rooms 25–33 · SE Lab · Library",
    src: "/maps/second.png",
    rooms: [
      room("second-male-wr", "Male WR", "amenity", { x: 42, y: 18, w: 10, h: 16 }, { aliases: ["male washroom"] }),
      room("second-female-wr", "Female WR", "amenity", { x: 54, y: 16, w: 10, h: 16 }, { aliases: ["female washroom"] }),
      room("second-library", "Library", "amenity", { x: 64, y: 4, w: 12, h: 28 }, { aliases: ["lib"] }),
      room("second-se-lab", "SE Lab 1", "lab", { x: 77, y: 16, w: 13, h: 28 }, { aliases: ["se lab", "software lab", "se lab-1"], capacity: 50 }),
      room("second-25", "25", "classroom", { x: 90, y: 38, w: 10, h: 16 }, { aliases: ["cr-25", "room 25"], capacity: 40 }),
      room("second-26", "26", "classroom", { x: 90, y: 54, w: 10, h: 16 }, { aliases: ["cr-26", "room 26"], capacity: 35 }),
      room("second-store-right", "Store", "amenity", { x: 84, y: 80, w: 8, h: 16 }),
      room("second-28", "28", "classroom", { x: 76, y: 48, w: 10, h: 14 }, { aliases: ["cr-28", "room 28"], capacity: 25 }),
      room("second-27", "27", "classroom", { x: 76, y: 62, w: 10, h: 16 }, { aliases: ["cr-27", "room 27"], capacity: 20 }),
      room("second-lift", "Lift", "amenity", { x: 42, y: 54, w: 8, h: 16 }, { aliases: ["elevator"] }),
      room("second-store", "Store", "amenity", { x: 34, y: 54, w: 8, h: 16 }),
      room("second-31", "31", "classroom", { x: 26, y: 54, w: 8, h: 16 }, { aliases: ["cr-31", "room 31"], capacity: 30 }),
      room("second-25-studio", "25 studio", "classroom", { x: 18, y: 54, w: 8, h: 16 }, { aliases: ["studio 25", "studio"] }),
      room("second-29", "29", "classroom", { x: 18, y: 70, w: 8, h: 16 }, { aliases: ["cr-29", "room 29"], capacity: 50 }),
      room("second-32", "32", "classroom", { x: 8, y: 54, w: 8, h: 16 }, { aliases: ["cr-32", "room 32"], capacity: 30 }),
      room("second-33", "33", "classroom", { x: 0, y: 54, w: 8, h: 16 }, { aliases: ["cr-33", "room 33"], capacity: 50 }),
      room("second-30", "30", "classroom", { x: 8, y: 70, w: 8, h: 16 }, { aliases: ["cr-30", "room 30"], capacity: 50 }),
    ],
  },
  {
    id: "third",
    chip: "3",
    title: "3rd floor",
    blurb: "CS labs, DLD, rooms 34–36",
    src: "/maps/third.png",
    rooms: [
      room("third-hod-cs", "HoD CS", "office", { x: 46, y: 14, w: 10, h: 14 }, { aliases: ["hod cs", "head cs"] }),
      room("third-cs-lab-2", "CS Lab-2", "lab", { x: 21, y: 27, w: 25, h: 20 }, { aliases: ["cs lab 2", "lab 2", "computer lab 2"], capacity: 50 }),
      room("third-reception", "CS reception", "office", { x: 46, y: 28, w: 10, h: 20 }, { aliases: ["cs reception", "reception cs"] }),
      room("third-male-staff", "Male staffroom", "office", { x: 62, y: 28, w: 12, h: 16 }),
      room("third-female-staff", "Female staffroom", "office", { x: 74, y: 28, w: 12, h: 16 }),
      room("third-dld", "DLD Lab", "lab", { x: 1, y: 48, w: 18, h: 26 }, { aliases: ["dld", "dld lab", "digital logic"], capacity: 40 }),
      room("third-34", "34", "classroom", { x: 82, y: 48, w: 17, h: 26 }, { aliases: ["cr-34", "room 34"], capacity: 40 }),
      room("third-36", "36", "classroom", { x: 21, y: 72, w: 17, h: 24 }, { aliases: ["cr-36", "room 36"], capacity: 25 }),
      room("third-cs-lab-1", "CS Lab-1", "lab", { x: 38, y: 72, w: 21, h: 24 }, { aliases: ["cs lab 1", "cs lab-1", "lab 1", "computer lab 1"], capacity: 70 }),
      room("third-35", "35", "classroom", { x: 59, y: 72, w: 18, h: 24 }, { aliases: ["cr-35", "room 35"], capacity: 35 }),
    ],
  },
];

export function floorById(id: FloorId) {
  return CAMPUS_FLOORS.find((floor) => floor.id === id) ?? CAMPUS_FLOORS[0]!;
}

export function allMapRooms() {
  return CAMPUS_FLOORS.flatMap((floor) =>
    floor.rooms.map((item) => ({ floor, room: item })),
  );
}

export function normalizeQuery(value: string) {
  return value
    .toLowerCase()
    .replace(/classroom/g, " ")
    .replace(/\broom\b/g, " ")
    .replace(/\bcr\b/g, " ")
    .replace(/[_./]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function floorHint(value?: string | null): FloorId | null {
  if (!value) return null;
  const text = normalizeQuery(value);
  if (/\b(ground|gf|g floor|0)\b/.test(text) || text === "g" || text === "0") return "ground";
  if (/\b(mezz|mezzanine)\b/.test(text) || text === "m") return "mezzanine";
  if (/\b(lang|language|english|psych)\b/.test(text)) return "languages";
  if (/\b(3rd|third|3)\b/.test(text) || text === "3") return "third";
  if (/\b(2nd|second|2)\b/.test(text) || text === "2") return "second";
  if (/\b(1st|first|1)\b/.test(text) || text === "1") return "first";
  return null;
}

function extractNumber(value: string) {
  const match = value.match(/\b(\d{1,3})\b/);
  return match?.[1] ?? null;
}

export function matchMapLocation(input: {
  name?: string | null;
  building?: string | null;
  floor?: string | null;
}): { floorId: FloorId; roomId: string } | null {
  const name = normalizeQuery([input.name, input.building].filter(Boolean).join(" "));
  if (!name) return null;
  const hinted = floorHint(input.floor) ?? floorHint(input.building);
  const number = extractNumber(name);
  const isLab = /\blab\b/.test(name);
  const isStudio = /\bstudio\b/.test(name);

  let best: { floorId: FloorId; roomId: string; score: number } | null = null;

  for (const { floor, room: item } of allMapRooms()) {
    let score = 0;
    if (item.aliases.includes(name)) score = 120;
    else if (item.aliases.some((alias) => alias === name || name === alias)) score = 120;
    else if (item.aliases.some((alias) => name.includes(alias) && alias.length >= 2)) score = 90;
    else if (item.aliases.some((alias) => alias.includes(name) && name.length >= 2)) score = 80;

    if (number && item.aliases.includes(number) && item.kind !== "amenity") {
      const numberScore = isStudio && item.id.includes("studio") ? 110 : isStudio ? 20 : 70;
      score = Math.max(score, numberScore);
    }

    if (isLab && item.kind === "lab") {
      if (/\bse\b/.test(name) && item.id.includes("se-lab")) score = Math.max(score, 115);
      else if (/\bdld\b/.test(name) && item.id.includes("dld")) score = Math.max(score, 115);
      else if (/\b3\b/.test(name) && item.id.includes("lab-3")) score = Math.max(score, 115);
      else if (/\b2\b/.test(name) && item.id.includes("lab-2")) score = Math.max(score, 115);
      else if (/\b1\b/.test(name) && item.id.includes("lab-1") && !item.id.includes("se")) {
        score = Math.max(score, 110);
      }
    }

    if (score <= 0) continue;
    if (hinted && floor.id === hinted) score += 18;
    if (/\bcs\b/.test(name) && (floor.id === "third" || item.kind === "lab")) score += 6;
    if (!best || score > best.score) best = { floorId: floor.id, roomId: item.id, score };
  }

  if (best && best.score >= 70) return { floorId: best.floorId, roomId: best.roomId };
  return best && best.score >= 50 ? best : null;
}

export function searchMapRooms(query: string) {
  const q = normalizeQuery(query);
  if (!q) return [] as ReturnType<typeof allMapRooms>;
  return allMapRooms()
    .map((hit) => {
      const hay = [hit.room.label, ...hit.room.aliases, hit.floor.title, hit.floor.chip].join(" ");
      const exact = hit.room.aliases.includes(q) || normalizeQuery(hit.room.label) === q;
      const starts = hit.room.aliases.some((alias) => alias.startsWith(q)) || normalizeQuery(hit.room.label).startsWith(q);
      const includes = hay.includes(q);
      const score = exact ? 3 : starts ? 2 : includes ? 1 : 0;
      return { ...hit, score };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.room.label.localeCompare(b.room.label))
    .slice(0, 8);
}
