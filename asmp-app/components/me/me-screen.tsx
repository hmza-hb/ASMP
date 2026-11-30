"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { logoutAction } from "@/app/actions/auth";
import { updateAvatarAction } from "@/app/actions/profile";
import { AcademicEditor, type AcademicDraft } from "@/components/me/academic-editor";
import { UserAvatar } from "@/components/user-avatar";
import { pagePadX } from "@/lib/mobile-layout";
import { avatarStorageKey, compressProfilePhoto } from "@/lib/profile-photo";
import { cn } from "@/lib/utils";

export type MeAcademic = {
  campus?: string;
  department?: string;
  program?: string;
  semester?: string;
  section?: string;
};

export function MeScreen({
  identityId,
  name,
  email,
  role,
  avatarUrl,
  academic,
  draft,
}: {
  identityId: string;
  name: string;
  email: string;
  role: "student" | "teacher";
  avatarUrl?: string | null;
  academic: MeAcademic;
  draft?: AcademicDraft | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(avatarUrl ?? null);
  const [editOpen, setEditOpen] = useState(false);
  const [pendingPhoto, startPhoto] = useTransition();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(avatarStorageKey(identityId));
      if (stored) setPhoto(stored);
    } catch {
      /* ignore */
    }
  }, [identityId, avatarUrl]);

  function onPickPhoto() {
    inputRef.current?.click();
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose a photo.");
      return;
    }
    try {
      const dataUrl = await compressProfilePhoto(file);
      setPhoto(dataUrl);
      try {
        localStorage.setItem(avatarStorageKey(identityId), dataUrl);
      } catch {
        /* quota */
      }
      startPhoto(async () => {
        const result = await updateAvatarAction(dataUrl);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Photo updated");
        router.refresh();
      });
    } catch {
      toast.error("Could not read that photo.");
    }
  }

  const student = role === "student";

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <div className={cn(pagePadX, "content-scroll min-h-0 flex-1 pt-[max(0.75rem,calc(env(safe-area-inset-top)+0.35rem))] pb-[calc(6.5rem+env(safe-area-inset-bottom))]")}>
        <header className="safe-top pb-2 pt-1">
          <p className="text-center text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">
            Me
          </p>
        </header>

        <div className="flex flex-col items-center pt-4 text-center">
          <button
            type="button"
            onClick={onPickPhoto}
            className="relative active:opacity-80"
            aria-label="Change profile photo"
          >
            <UserAvatar
              name={name}
              avatarUrl={photo}
              identityId={identityId}
              size="xl"
              className="ring-black/10 bg-black text-white"
            />
            <span className="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full bg-black text-white ring-2 ring-[#F2F2F7]">
              <Camera className="size-3.5" strokeWidth={2.2} />
            </span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void onPhoto(file);
            }}
          />
          <h1 className="mt-4 text-[28px] font-bold tracking-tight">{name}</h1>
          <p className="mt-1 max-w-full truncate text-[15px] text-muted">{email}</p>
          <p className="mt-1 text-[13px] text-muted">
            {student ? "Student" : "Teacher"}
            {pendingPhoto ? " · Updating photo" : ""}
          </p>
        </div>

        {student ? (
          <section className="mt-8 overflow-hidden rounded-[22px] bg-white ring-1 ring-black/5">
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">
                Class details
              </p>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="text-[15px] font-semibold text-blue active:opacity-60"
              >
                Edit
              </button>
            </div>
            <Row label="Campus" value={academic.campus} />
            <Row label="Department" value={academic.department} />
            <Row label="Class" value={academic.program} />
            <Row label="Semester" value={academic.semester} />
            <Row label="Section" value={academic.section} last />
          </section>
        ) : (
          <section className="mt-8 overflow-hidden rounded-[22px] bg-white ring-1 ring-black/5">
            <Row label="Role" value="Teacher" />
            {academic.department ? <Row label="Designation" value={academic.department} last /> : null}
          </section>
        )}

        <form action={logoutAction} className="mt-6">
          <button
            type="submit"
            className="flex h-14 w-full items-center justify-center rounded-full bg-white text-[17px] font-semibold text-red ring-1 ring-black/5"
          >
            Sign out
          </button>
        </form>
      </div>

      {student && draft ? (
        <AcademicEditor open={editOpen} onClose={() => setEditOpen(false)} initial={draft} />
      ) : null}
    </div>
  );
}

function Row({
  label,
  value,
  last,
}: {
  label: string;
  value?: string;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[52px] items-center justify-between gap-4 px-4 py-3",
        !last && "border-b border-black/[0.06]",
      )}
    >
      <span className="text-[15px] text-muted">{label}</span>
      <span className="flex max-w-[62%] items-center gap-1 text-right text-[15px] font-medium">
        <span className="truncate">{value?.trim() || "Not set"}</span>
        {!value?.trim() ? <ChevronRight className="size-4 shrink-0 text-black/20" /> : null}
      </span>
    </div>
  );
}
