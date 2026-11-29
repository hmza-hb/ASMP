"use client";

import { ChevronsUpDownIcon, LogOutIcon, UserRoundIcon } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DevIdentity } from "@/types/database";

export function AccountMenu({
  identity,
  collapsed,
}: {
  identity: DevIdentity;
  collapsed: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-1 py-1 text-left transition-colors hover:bg-sidebar-accent",
          collapsed && "justify-center px-0",
        )}
      >
        <Avatar className="size-6">
          <AvatarFallback className="bg-[#eef0fb] text-[10px] text-brand">
            {initials(identity.display_name)}
          </AvatarFallback>
        </Avatar>
        {!collapsed ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium">{identity.display_name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{identity.email}</p>
            </div>
            <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
          </>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="text-[13px] font-medium">{identity.display_name}</p>
          <p className="text-[11px] font-normal text-muted-foreground">{identity.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <UserRoundIcon />
          Head of department
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            void logoutAction();
          }}
        >
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}