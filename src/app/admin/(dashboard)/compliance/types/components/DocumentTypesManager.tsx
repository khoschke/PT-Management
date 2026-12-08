"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import type { DocumentExpiryRule, DocumentRequiredFor, DocumentType } from "@/lib/types";
import { addDocumentType, setDocumentTypeActive, updateDocumentType } from "../actions";
import { initialDocumentTypeFormState } from "../state";

const inputClass =
  "mt-1.5 w-full rounded-xl border-none bg-fill px-3.5 py-2.5 text-sm text-foreground outline-none ring-1 ring-transparent transition focus:ring-2 focus:ring-foreground";

const ruleLabel: Record<DocumentExpiryRule, string> = {
  none: "No expiry",
  optional: "Expiry optional",
  required: "Expiry required",
};

const requiredLabel: Record<DocumentRequiredFor, string> = {
  nobody: "Optional",
  pts: "Required for PTs",
  everyone: "Required for PTs and staff",
};

function SaveButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="press rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
    >
      {pending ? "Saving..." : label}
    </button>
  );
}

function TypeFields({ defaults }: { defaults?: DocumentType }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="text-sm font-semibold text-foreground">Name</label>
        <input name="label" type="text" required maxLength={80} defaultValue={defaults?.label} className={inputClass} />
      </div>
      <div>
        <label className="text-sm font-semibold text-foreground">Expiry rule</label>
        <select name="expiryRule" defaultValue={defaults?.expiry_rule ?? "optional"} className={inputClass}>
          <option value="none">No expiry date</option>
          <option value="optional">Expiry optional</option>
          <option value="required">Expiry required</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="text-sm font-semibold text-foreground">Who needs one</label>
        <select name="requiredFor" defaultValue={defaults?.required_for ?? "nobody"} className={inputClass}>
          <option value="nobody">Optional: nobody is chased for it</option>
          <option value="pts">Every active PT</option>
          <option value="everyone">Every active PT and staff member</option>
        </select>
        <p className="mt-1 text-xs text-secondary-label">
          Anyone who needs one and doesn&rsquo;t have a current one shows as Action needed on Compliance.
        </p>
      </div>
    </div>
  );
}

function TypeRow({ type }: { type: DocumentType }) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const boundUpdate = updateDocumentType.bind(null, type.id);
  const [state, formAction] = useActionState(boundUpdate, initialDocumentTypeFormState);

  const [lastHandledState, setLastHandledState] = useState(state);
  if (state !== lastHandledState) {
    setLastHandledState(state);
    if (state.status === "success" && editing) setEditing(false);
  }

  return (
    <li className="rounded-2xl border border-black/5 bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold tracking-tight text-foreground">{type.label}</span>
            {!type.is_custom && (
              <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-semibold text-secondary-label">
                Built-in
              </span>
            )}
            {!type.active && (
              <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-semibold text-secondary-label">
                Hidden
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-secondary-label">
            {requiredLabel[type.required_for]} · {ruleLabel[type.expiry_rule]}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="press rounded-full bg-fill px-3 py-1.5 text-xs font-semibold text-foreground"
          >
            {editing ? "Cancel" : "Edit"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                await setDocumentTypeActive(type.id, !type.active);
              })
            }
            className="press rounded-full bg-fill px-3 py-1.5 text-xs font-semibold text-foreground disabled:opacity-50"
          >
            {type.active ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      {editing && (
        <form action={formAction} className="mt-4 border-t border-black/5 pt-4">
          {state.status === "error" && state.message && (
            <div className="mb-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{state.message}</div>
          )}
          <TypeFields defaults={type} />
          <div className="mt-3">
            <SaveButton label="Save changes" />
          </div>
        </form>
      )}
    </li>
  );
}

function AddTypeForm() {
  const [state, formAction] = useActionState(addDocumentType, initialDocumentTypeFormState);
  const [open, setOpen] = useState(false);

  const [lastHandledState, setLastHandledState] = useState(state);
  if (state !== lastHandledState) {
    setLastHandledState(state);
    if (state.status === "success" && open) setOpen(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="press self-start rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-white"
      >
        Add document type
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-black/5 bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_2px_8px_rgba(0,0,0,0.04)]"
    >
      <h2 className="text-sm font-semibold text-foreground">New document type</h2>
      {state.status === "error" && state.message && (
        <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{state.message}</div>
      )}
      <div className="mt-3">
        <TypeFields />
      </div>
      <div className="mt-3 flex gap-2">
        <SaveButton label="Add type" />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="press rounded-full bg-fill px-4 py-2 text-sm font-semibold text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function DocumentTypesManager({ types }: { types: DocumentType[] }) {
  return (
    <div className="mt-6 flex flex-col gap-4">
      <AddTypeForm />
      <ul className="flex flex-col gap-3">
        {types.map((type) => (
          <TypeRow key={type.id} type={type} />
        ))}
      </ul>
    </div>
  );
}
