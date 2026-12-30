"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "~/trpc/react";

export function useRevealInvitation(saved: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (saved) ref.current?.scrollIntoView({ block: "nearest" });
  }, [saved]);
  return ref;
}

export function InviteDelivery({ saved }: { saved: boolean }) {
  const { data: enabled } = api.sharing.emailEnabled.useQuery(undefined, {
    staleTime: 60_000,
  });
  let message = "Invitations go to the reader’s Knotion Inbox.";
  if (enabled)
    message = "Invitations go to Inbox. New readers also get an email.";
  if (enabled === false)
    message = "Email is off. Copy the link after inviting the reader.";
  if (saved)
    message =
      enabled === false
        ? "Invitation saved in Inbox. Copy the link to send it."
        : "Invitation added to Inbox.";
  return (
    <p role="status" className={saved ? "text-accent! font-medium" : "muted"}>
      {message}
    </p>
  );
}

export function CopyInvitation({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  async function copy() {
    const url = new URL(
      "/invite/" + encodeURIComponent(id),
      window.location.origin,
    );
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
    } catch {
      setManual(url.href);
    }
  }
  if (manual)
    return (
      <input
        className="w-full"
        readOnly
        value={manual}
        aria-label="Invitation link"
        autoFocus
        onFocus={(event) => event.target.select()}
      />
    );
  return (
    <button
      type="button"
      className="fine-link text-accent text-caption min-h-7"
      onClick={copy}
      aria-live="polite"
    >
      {copied ? "Copied" : "Copy invitation link"}
    </button>
  );
}
