"use client";

import { useRef, useState } from "react";
import { Copy, Check } from "lucide-react";

const address = "chrome://extensions";

export function ExtensionsAddress() {
  const field = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("Copy address");
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setStatus("Copied");
    } catch {
      field.current?.select();
      setStatus("Select and copy");
    }
  }
  return (
    <div className="row mt-3 flex-wrap gap-2">
      <input
        ref={field}
        aria-label="Chrome extensions address"
        value={address}
        readOnly
        onFocus={(event) => event.target.select()}
        className="rounded-control bg-wash text-ink h-[38px] w-[188px] px-3 font-mono text-[13px]"
      />
      <button
        className="secondary"
        type="button"
        onClick={copy}
        aria-live="polite"
      >
        {status === "Copied" ? <Check size={15} /> : <Copy size={15} />}
        {status}
      </button>
    </div>
  );
}
