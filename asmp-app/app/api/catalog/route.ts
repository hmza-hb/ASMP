import { NextRequest, NextResponse } from "next/server";
import {
  institutionIdForCity,
  listCampuses,
  listDepartmentsForCampus,
  listPrograms,
  listSections,
  listSemesters,
  listTeachersForWorkspace,
} from "@/lib/db/catalog";

export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind");
  const workspaceId = request.nextUrl.searchParams.get("workspaceId") ?? "";
  const semesterId = request.nextUrl.searchParams.get("semesterId") ?? "";
  const city = request.nextUrl.searchParams.get("city") ?? "";
  const departmentId = request.nextUrl.searchParams.get("departmentId") ?? "";

  if (kind === "institution" && city) {
    const id = await institutionIdForCity(city);
    return NextResponse.json({ id });
  }
  if (kind === "campuses") {
    return NextResponse.json({ items: await listCampuses() });
  }
  if (kind === "departments" && city) {
    return NextResponse.json({ items: await listDepartmentsForCampus(city) });
  }
  if (kind === "programs" && departmentId) {
    return NextResponse.json({ items: await listPrograms(departmentId) });
  }
  if (kind === "semesters" && workspaceId) {
    return NextResponse.json({ items: await listSemesters(workspaceId) });
  }
  if (kind === "sections" && workspaceId) {
    return NextResponse.json({ items: await listSections(workspaceId, semesterId || undefined) });
  }
  if (kind === "teachers" && workspaceId) {
    return NextResponse.json({ items: await listTeachersForWorkspace(workspaceId) });
  }
  return NextResponse.json({ items: [] });
}
