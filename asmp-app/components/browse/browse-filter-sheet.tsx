"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import type { BrowsePayload } from "@/lib/db/browse";
import { cn } from "@/lib/utils";

export type BrowseFilters = {
  departmentId: string;
  semesterId: string;
  sectionId: string;
  teacherId: string;
};

export function BrowseFilterSheet({
  open,
  onClose,
  payload,
  filters,
  onChange,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  payload: BrowsePayload;
  filters: BrowseFilters;
  onChange: (next: BrowseFilters) => void;
  onReset: () => void;
}) {
  const semesters = payload.semesters.filter(
    (s) => filters.departmentId === "all" || s.workspaceId === filters.departmentId,
  );
  const sections = payload.sections.filter((s) => {
    if (filters.departmentId !== "all" && s.workspaceId !== filters.departmentId) return false;
    if (filters.semesterId !== "all" && s.semesterId !== filters.semesterId) return false;
    return true;
  });
  const teachers = payload.teachers.filter((t) => {
    if (filters.departmentId !== "all" && t.workspaceId !== filters.departmentId) return false;
    return true;
  });

  return (
    <AnimatePresence>
      {open ? (
        <div className="absolute inset-0 z-50 flex flex-col justify-end overflow-hidden">
          <motion.button
            type="button"
            aria-label="Close filters"
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal
            aria-label="Browse filters"
            className="relative z-10 w-full max-w-full rounded-t-[24px] bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 400 }}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15" />
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-semibold tracking-tight">Filters</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onReset}
                  className="text-[14px] font-medium text-blue"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="grid size-9 place-items-center rounded-full bg-[#f2f2f7]"
                  aria-label="Close"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[min(52vh,380px)] space-y-3 overflow-y-auto overscroll-contain pr-0.5">
              <SheetPicker
                label="Department"
                value={filters.departmentId}
                onChange={(departmentId) =>
                  onChange({ ...filters, departmentId, semesterId: "all", sectionId: "all", teacherId: "all" })
                }
                options={[
                  { value: "all", label: "All departments" },
                  ...payload.departments.map((d) => ({
                    value: d.workspaceId,
                    label: d.name,
                  })),
                ]}
              />
              <SheetPicker
                label="Semester"
                value={filters.semesterId}
                onChange={(semesterId) =>
                  onChange({ ...filters, semesterId, sectionId: "all", teacherId: "all" })
                }
                options={[
                  { value: "all", label: "All semesters" },
                  ...semesters.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
              <SheetPicker
                label="Section"
                value={filters.sectionId}
                onChange={(sectionId) => onChange({ ...filters, sectionId, teacherId: "all" })}
                options={[
                  { value: "all", label: "All sections" },
                  ...sections.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
              <SheetPicker
                label="Teacher"
                value={filters.teacherId}
                onChange={(teacherId) => onChange({ ...filters, teacherId })}
                options={[
                  { value: "all", label: "All teachers" },
                  ...teachers.map((t) => ({ value: t.id, label: t.name })),
                ]}
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-black text-[16px] font-semibold text-white"
            >
              Show results
            </button>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

function SheetPicker({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const [expanded, setExpanded] = useState(false);
  const selected = options.find((option) => option.value === value)?.label ?? "Choose";

  return (
    <div className="w-full min-w-0">
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl bg-[#f2f2f7] px-3 text-left ring-1 ring-black/[0.05]"
      >
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-foreground">{selected}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-muted transition-transform", expanded && "rotate-180")}
        />
      </button>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-1.5 max-h-44 overflow-y-auto overscroll-contain rounded-xl bg-[#f2f2f7] p-1 ring-1 ring-black/[0.05]"
          >
            {options.map((option) => {
              const active = option.value === value;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setExpanded(false);
                    }}
                    className={cn(
                      "flex w-full min-w-0 items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-[15px]",
                      active ? "bg-white font-semibold shadow-sm" : "text-foreground active:bg-white/60",
                    )}
                  >
                    <span className="min-w-0 truncate">{option.label}</span>
                    {active ? <Check className="size-4 shrink-0 text-blue" strokeWidth={2.5} /> : null}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}