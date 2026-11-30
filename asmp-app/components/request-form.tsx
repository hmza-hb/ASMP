"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { submitTeacherRequestAction } from "@/app/actions/requests";
import type { RequestRow } from "@/lib/db/requests";

const TYPES = [
  { value: "makeup_class", label: "Makeup class" },
  { value: "class_cancellation", label: "Cancel a class" },
  { value: "room_change", label: "Room change" },
  { value: "schedule_change", label: "Move a slot" },
] as const;

export function RequestForm({
  workspaceId,
  requests,
}: {
  workspaceId: string;
  requests: RequestRow[];
}) {
  const [requestType, setRequestType] = useState<(typeof TYPES)[number]["value"]>("makeup_class");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pending, start] = useTransition();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[34px] font-bold tracking-tight">Requests</h1>
        <p className="mt-1 text-[15px] text-muted">
          Makeup, cancellation, room change. HoDs see these in the admin app.
        </p>
      </header>

      <form
        className="space-y-3 rounded-[22px] bg-white p-4 ring-1 ring-black/5"
        onSubmit={(event) => {
          event.preventDefault();
          start(async () => {
            const result = await submitTeacherRequestAction({
              workspaceId,
              requestType,
              title,
              description,
            });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Sent to your department.");
            setTitle("");
            setDescription("");
          });
        }}
      >
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {TYPES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setRequestType(item.value)}
              className={`shrink-0 rounded-full px-3 py-2 text-[13px] font-medium ${
                requestType === item.value ? "bg-black text-white" : "bg-fill text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <input
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Short title"
          className="h-12 w-full rounded-[14px] bg-background px-3 text-[16px] outline-none"
        />
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What should change, and when?"
          rows={3}
          className="w-full rounded-[14px] bg-background px-3 py-3 text-[16px] outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="flex h-12 w-full items-center justify-center rounded-full bg-blue text-[16px] font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send request"}
        </button>
      </form>

      <section className="space-y-2">
        {requests.length === 0 ? (
          <p className="px-1 text-[15px] text-muted">Nothing sent yet.</p>
        ) : (
          requests.map((item) => (
            <article key={item.id} className="rounded-[18px] bg-white px-4 py-3 ring-1 ring-black/5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[16px] font-semibold">{item.title}</p>
                <Status status={item.status} />
              </div>
              <p className="mt-1 text-[13px] capitalize text-muted">
                {item.request_type.replaceAll("_", " ")}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

function Status({ status }: { status: string }) {
  const tone =
    status === "approved"
      ? "text-green"
      : status === "rejected"
        ? "text-red"
        : "text-orange";
  return <span className={`text-[12px] font-semibold capitalize ${tone}`}>{status}</span>;
}
