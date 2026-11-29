"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { decideRequestAction, saveRequestAction } from "@/app/actions/operations";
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
import { Textarea } from "@/components/ui/textarea";
import { REQUEST_TYPES } from "@/lib/data/catalogs";
import { formatDateTime } from "@/lib/format";
import type { RequestRecord } from "@/types/database";

export function RequestsView({
  slug,
  workspaceId,
  requests,
}: {
  slug: string;
  workspaceId: string;
  requests: RequestRecord[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    requestType: "makeup_class",
    title: "",
    description: "",
    requesterName: "",
    requesterRole: "teacher",
  });

  return (
    <div>
      <PageHeader
        title="Requests"
        description="Prepared for future teacher and student apps. Administrators can review and create sample requests now."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            New request
          </Button>
        }
      />
      <EntityTable
        rows={requests}
        search={(row, query) =>
          row.title.toLowerCase().includes(query) || row.requester_name.toLowerCase().includes(query)
        }
        empty={
          <EmptyState
            title="No requests yet."
            description="Create a sample request to develop the review interface."
            actionLabel="New request"
            onAction={() => setOpen(true)}
          />
        }
        columns={[
          { header: "Title", cell: (row) => row.title },
          {
            header: "Type",
            cell: (row) => row.request_type.replaceAll("_", " "),
          },
          { header: "From", cell: (row) => row.requester_name },
          {
            header: "Status",
            cell: (row) => (
              <StatusBadge
                tone={
                  row.status === "approved" ? "success" : row.status === "rejected" ? "danger" : "warning"
                }
              >
                {row.status}
              </StatusBadge>
            ),
          },
          { header: "Opened", cell: (row) => formatDateTime(row.created_at) },
          {
            header: "",
            className: "text-right",
            cell: (row) =>
              row.status === "pending" ? (
                <div className="flex justify-end gap-1">
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={async (event) => {
                      event.stopPropagation();
                      const result = await decideRequestAction(slug, row.id, "approved");
                      if (!result.ok) return toast.error(result.error);
                      toast.success("Request approved.");
                      router.refresh();
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    size="xs"
                    variant="destructive"
                    onClick={async (event) => {
                      event.stopPropagation();
                      const result = await decideRequestAction(slug, row.id, "rejected");
                      if (!result.ok) return toast.error(result.error);
                      toast.success("Request rejected.");
                      router.refresh();
                    }}
                  >
                    Reject
                  </Button>
                </div>
              ) : null,
          },
        ]}
      />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Create request</SheetTitle>
          </SheetHeader>
          <form
            className="grid gap-3 px-4"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                const result = await saveRequestAction(slug, workspaceId, form);
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Request created.");
                setOpen(false);
                router.refresh();
              });
            }}
          >
            <Field label="Type">
              <Select value={form.requestType} onValueChange={(value) => setForm({ ...form, requestType: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REQUEST_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Title">
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </Field>
            <Field label="Requester">
              <Input
                value={form.requesterName}
                onChange={(event) => setForm({ ...form, requesterName: event.target.value })}
              />
            </Field>
            <Field label="Role">
              <Select
                value={form.requesterRole}
                onValueChange={(value) => setForm({ ...form, requesterRole: value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="teacher">Teacher</SelectItem>
                  <SelectItem value="student">Student</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Description">
              <Textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </Field>
            <SheetFooter>
              <Button type="submit" loading={pending}>
                {pending ? "Creating..." : "Create"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
