"use client";

import {
  ChevronsLeftIcon,
  ChevronsRightIcon,
  Settings2Icon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NumlMark } from "@/components/app/logo";
import { WorkspaceSwitcher } from "@/components/app/workspace-switcher";
import { AccountMenu } from "@/components/app/account-menu";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { NAV_SECTIONS } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui";
import type { DevIdentity, WorkspaceWithRelations } from "@/types/database";

export function AppSidebar({
  workspace,
  workspaces,
  identity,
}: {
  workspace: WorkspaceWithRelations;
  workspaces: WorkspaceWithRelations[];
  identity: DevIdentity;
}) {
  const pathname = usePathname();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggle = useUiStore((state) => state.toggleSidebar);
  const base = `/w/${workspace.slug}`;

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out",
        collapsed ? "w-[56px]" : "w-[244px]",
      )}
    >
      <div className={cn("flex items-center gap-2 px-3 pt-3", collapsed && "justify-center px-2")}>
        <NumlMark collapsed={collapsed} />
      </div>
      <div className="px-2 pt-3">
        <WorkspaceSwitcher
          current={workspace}
          workspaces={workspaces}
          collapsed={collapsed}
        />
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-3">
            {!collapsed ? (
              <p className="px-2 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {section.title}
              </p>
            ) : null}
            <div className="grid gap-0.5">
              {section.items.map((item) => {
                const href = `${base}${item.href}`;
                const active =
                  item.href === ""
                    ? pathname === base
                    : pathname === href || pathname.startsWith(`${href}/`);
                const link = (
                  <Link
                    href={href}
                    className={cn(
                      "relative flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
                      collapsed && "justify-center px-0",
                      active && "bg-sidebar-accent text-foreground",
                    )}
                  >
                    {active ? (
                      <span className="absolute left-0 top-1.5 h-5 w-0.5 rounded-full bg-brand" />
                    ) : null}
                    <item.icon className="size-4 shrink-0" />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  </Link>
                );
                if (!collapsed) return <div key={item.href}>{link}</div>;
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-auto border-t border-sidebar-border p-2">
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <AccountMenu identity={identity} collapsed={collapsed} />
              </div>
            </TooltipTrigger>
            <TooltipContent side="right">{identity.display_name}</TooltipContent>
          </Tooltip>
        ) : (
          <AccountMenu identity={identity} collapsed={collapsed} />
        )}
        <div className={cn("mt-1 flex items-center", collapsed ? "justify-center" : "justify-between px-1")}>
          {!collapsed ? (
            <Link
              href={`${base}/settings`}
              className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground"
            >
              <Settings2Icon className="size-3.5" />
              Preferences
            </Link>
          ) : null}
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={toggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRightIcon /> : <ChevronsLeftIcon />}
          </Button>
        </div>
      </div>
    </aside>
  );
}
