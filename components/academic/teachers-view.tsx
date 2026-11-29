"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteTeacherAction, saveTeacherAction } from "@/app/actions/academic";
import { ConfirmButton } from "@/components/app/confirm-button";
import { EmptyState } from "@/components/app/empty-state";
import { EntityTable } from "@/components/app/entity-table";
import { Field } from "@/components/app/field";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TeacherInviteDialog } from "@/components/academic/teacher-invite-dialog";
import { DESIGNATIONS, EMPLOYMENT_STATUSES } from "@/lib/data/catalogs";
import type { Teacher } from "@/types/database";

export function TeachersView({
  workspaceId,
  departmentId,
  slug,
  teachers,
  openCreate = false,
}: {
  workspaceId: string;
  departmentId: string;
  slug: string;
  teachers: Teacher[];
  openCreate?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(openCreate);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [status, setStatus] = useState<string>("all");
  const [pending, setPending] = useState(false);
  const [inviteDialog, setInviteDialog] = useState<{
    url: string;
    expiresAt: string;
    name: string;
    email: string;
  } | null>(null);

  const rows = useMemo(
    () => (status === "all" ? teachers : teachers.filter((item) => item.employment_status === status)),
    [status, teachers],
  );

  function startCreate() {
    setEditing(null);
    setOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Teachers"
        description="Faculty records for this department workspace."
        actions={
          <Button size="sm" onClick={startCreate}>
            Add Teacher
          </Button>
        }
      />
      <EntityTable
        rows={rows}
        searchPlaceholder="Search teachers"
        search={(row, query) =>
          row.full_name.toLowerCase().includes(query) ||
          row.official_email.toLowerCase().includes(query) ||
          row.designation.toLowerCase().includes(query)
        }
        onRowClick={(row) => router.push(`/w/${slug}/teachers/${row.id}`)}
        toolbar={
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-40" size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {EMPLOYMENT_STATUSES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        empty={
          <EmptyState
            title="No teachers yet."
            description="Add your department's faculty to start assigning courses."
            actionLabel="Add Teacher"
            onAction={startCreate}
          />
        }
        columns={[
          { header: "Name", cell: (row) => row.full_name },
          { header: "Email", cell: (row) => row.official_email, className: "text-muted-foreground" },
          { header: "Designation", cell: (row) => row.designation },
          {
            header: "Status",
            cell: (row) => (
              <StatusBadge tone={row.employment_status === "active" ? "success" : "warning"}>
                {row.employment_status.replaceAll("_", " ")}
              </StatusBadge>
            ),
          },
        ]}
      />
      <TeacherSheet
        open={open}
        onOpenChange={setOpen}
        teacher={editing}
        pending={pending}
        workspaceId={workspaceId}
        departmentId={departmentId}
        slug={slug}
        teacherId={editing?.id}
        onSubmit={async (formData) => {
          setPending(true);
          const result = await saveTeacherAction(formData);
          setPending(false);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success(editing ? "Teacher updated." : "Teacher added.");
          setOpen(false);
          if (result.data.inviteUrl) {
            setInviteDialog({
              url: result.data.inviteUrl,
              expiresAt: result.data.inviteExpiresAt ?? "",
              name: result.data.teacher.full_name,
              email: result.data.teacher.official_email,
            });
          }
          router.refresh();
        }}
      />
      <TeacherInviteDialog
        open={inviteDialog !== null}
        onOpenChange={(value) => !value && setInviteDialog(null)}
        inviteUrl={inviteDialog?.url ?? null}
        expiresAt={inviteDialog?.expiresAt ?? null}
        teacherName={inviteDialog?.name ?? ""}
        email={inviteDialog?.email ?? ""}
      />
    </div>
  );
}

export function TeacherSheet({
  open,
  onOpenChange,
  teacher,
  workspaceId,
  departmentId,
  slug,
  teacherId,
  pending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher: Teacher | null;
  workspaceId: string;
  departmentId: string;
  slug: string;
  teacherId?: string;
  pending: boolean;
  onSubmit: (formData: FormData) => Promise<unknown>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(teacher?.avatar_url ?? null);
  const [form, setForm] = useState({
    fullName: teacher?.full_name ?? "",
    officialEmail: teacher?.official_email ?? "",
    designation: teacher?.designation ?? "Lecturer",
    qualification: teacher?.qualification ?? "",
    phone: teacher?.phone ?? "",
    avatarUrl: teacher?.avatar_url ?? "",
    employmentStatus: (teacher?.employment_status ?? "active") as Teacher["employment_status"],
  });

  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value);
        if (value) {
          setForm({
            fullName: teacher?.full_name ?? "",
            officialEmail: teacher?.official_email ?? "",
            designation: teacher?.designation ?? "Lecturer",
            qualification: teacher?.qualification ?? "",
            phone: teacher?.phone ?? "",
            avatarUrl: teacher?.avatar_url ?? "",
            employmentStatus: teacher?.employment_status ?? "active",
          });
          setAvatarPreview(teacher?.avatar_url ?? null);
        }
      }}
    >
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{teacher ? "Edit teacher" : "Add teacher"}</SheetTitle>
        </SheetHeader>
        <form
          className="grid gap-3 px-4"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData();
            formData.set("workspaceId", workspaceId);
            formData.set("departmentId", departmentId);
            formData.set("slug", slug);
            if (teacherId) formData.set("teacherId", teacherId);
            formData.set("payload", JSON.stringify(form));
            const file = fileRef.current?.files?.[0];
            if (file) formData.set("avatar", file);
            void onSubmit(formData);
          }}
        >
          <Field label="Full name">
            <Input
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              required
            />
          </Field>
          <Field label="Official email">
            <Input
              type="email"
              value={form.officialEmail}
              onChange={(event) => setForm({ ...form, officialEmail: event.target.value })}
              required
            />
          </Field>
          <Field label="Designation">
            <Select
              value={form.designation}
              onValueChange={(value) => setForm({ ...form, designation: value })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DESIGNATIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Qualification" hint="Optional.">
            <Input
              value={form.qualification}
              onChange={(event) => setForm({ ...form, qualification: event.target.value })}
            />
          </Field>
          <Field label="Phone">
            <Input
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </Field>
          <Field label="Profile picture" hint="Optional. JPG, PNG, or WebP up to 2 MB.">
            <div className="flex items-center gap-3">
              {avatarPreview ? (
                <Image
                  src={avatarPreview}
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                  className="size-12 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="flex size-12 items-center justify-center rounded-full border border-dashed border-border text-[11px] text-muted-foreground">
                  None
                </span>
              )}
              <Input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="text-[12px]"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) {
                    setAvatarPreview(form.avatarUrl || null);
                    return;
                  }
                  setAvatarPreview(URL.createObjectURL(file));
                }}
              />
            </div>
          </Field>
          <Field label="Employment status">
            <Select
              value={form.employmentStatus}
              onValueChange={(value) =>
                setForm({ ...form, employmentStatus: value as Teacher["employment_status"] })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EMPLOYMENT_STATUSES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <SheetFooter>
            <Button type="submit" loading={pending}>
              {pending ? "Saving..." : "Save teacher"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function TeacherDelete({ id, slug }: { id: string; slug: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      title="Delete teacher"
      description="This teacher will be removed from new assignments. Historical timetable records are kept."
      confirmLabel="Delete"
      onConfirm={async () => {
        const result = await deleteTeacherAction(id, slug);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Teacher deleted.");
        router.push(`/w/${slug}/teachers`);
        router.refresh();
      }}
    >
      Delete
    </ConfirmButton>
  );
}
