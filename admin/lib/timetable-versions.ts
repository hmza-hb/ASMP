import type { TimetableStatus, TimetableVersion } from "@/types/database";

export type VersionKind = "draft" | "published" | "planned";

export function versionKind(status: TimetableStatus | string): VersionKind {
  if (status === "published") return "published";
  if (status === "draft") return "draft";
  return "planned";
}

export function versionKindLabel(kind: VersionKind) {
  if (kind === "published") return "Published";
  if (kind === "draft") return "Draft";
  return "Planned";
}

export function versionKindTone(kind: VersionKind): "success" | "warning" | "brand" {
  if (kind === "published") return "success";
  if (kind === "draft") return "warning";
  return "brand";
}

export function orderVersions(versions: TimetableVersion[]) {
  const rank: Record<VersionKind, number> = { published: 0, draft: 1, planned: 2 };
  return [...versions].sort((a, b) => {
    const kindA = versionKind(a.status);
    const kindB = versionKind(b.status);
    if (rank[kindA] !== rank[kindB]) return rank[kindA] - rank[kindB];
    return (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at);
  });
}

export function firstVersionOfKind(versions: TimetableVersion[], kind: VersionKind) {
  return orderVersions(versions).find((item) => versionKind(item.status) === kind) ?? null;
}
