"use client";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { Session } from "next-auth";

export type Overlay = "save" | "search" | "account" | "invite" | null;
export type Reader = {
  user: Session["user"];
  open: (dialog: Overlay) => void;
  toast: (text: string, undo?: () => void) => void;
  drafts: Map<string, string>;
  positions: Map<string, number>;
};
export const ReaderContext = createContext<Reader | null>(null);
export function useReader() {
  const reader = useContext(ReaderContext);
  if (!reader) throw new Error("Reader context unavailable");
  return reader;
}
export function useLocation() {
  const path = usePathname();
  const params = useSearchParams().toString();
  return path + (params ? "?" + params : "");
}
// The header stays put. Only the reading area and the two Inbox columns scroll.
export function useReadingPosition<T extends HTMLElement>(
  key: string,
  ready: boolean,
) {
  const { positions } = useReader();
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !ready) return;
    el.scrollTop = positions.get(key) ?? 0;
    const remember = () => {
      positions.set(key, el.scrollTop);
    };
    el.addEventListener("scroll", remember);
    return () => el.removeEventListener("scroll", remember);
  }, [positions, key, ready]);
  return ref;
}
export function Page({
  children,
  ready = true,
  className = "",
}: {
  children: ReactNode;
  ready?: boolean;
  className?: string;
}) {
  const location = useLocation();
  const ref = useReadingPosition<HTMLElement>(location, ready);
  return (
    <main ref={ref} id="reading" tabIndex={-1} className={`page ${className}`}>
      {children}
    </main>
  );
}
