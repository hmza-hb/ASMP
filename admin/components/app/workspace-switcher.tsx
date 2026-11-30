"use client";

import { ChevronsUpDownIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { switchWorkspaceAction } from "@/app/actions/workspace";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { WorkspaceWithRelations } from "@/types/database";

export function WorkspaceSwitcher({
  current,
  workspaces,
  collapsed,
}: {
  current: WorkspaceWithRelations;
  workspaces: WorkspaceWithRelations[];
  collapsed: boolean;
}) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent",
          collapsed && "justify-center px-0",
        )}
      >
        <div className="flex size-5 shrink-0 items-center justify-center rounded bg-[#eef0fb] text-[10px] font-semibold text-brand">
          {current.department.code.slice(0, 2)}
        </div>
        {!collapsed ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{current.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {current.academic_year.label}
              </p>
            </div>
            <ChevronsUpDownIcon className="size-3.5 text-muted-foreground" />
          </>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Workspaces
        </DropdownMenuLabel>
        {workspaces.map((workspace) => (
          <DropdownMenuItem
            key={workspace.id}
            onClick={() => {
              if (workspace.slug !== current.slug) {
                void switchWorkspaceAction(workspace.slug);
              }
            }}
          >
            <span className="truncate">{workspace.name}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/onboarding")}>
          <PlusIcon />
          Create workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
