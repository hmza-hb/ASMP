"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveCourseAction } from "@/app/actions/academic";
import { CourseSheet } from "@/components/academic/courses-view";
import { Button } from "@/components/ui/button";
import type { Course, Semester } from "@/types/database";

export function CourseEditorClient({
  workspaceId,
  departmentId,
  slug,
  course,
  semesters,
  semesterIds,
}: {
  workspaceId: string;
  departmentId: string;
  slug: string;
  course: Course;
  semesters: Semester[];
  semesterIds: string[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Edit
      </Button>
      <CourseSheet
        open={open}
        onOpenChange={setOpen}
        course={course}
        selectedSemesterIds={semesterIds}
        semesters={semesters}
        onSubmit={async (input) => {
          const result = await saveCourseAction(workspaceId, departmentId, slug, input, course.id);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Course updated.");
          setOpen(false);
          router.refresh();
        }}
      />
    </>
  );
}
