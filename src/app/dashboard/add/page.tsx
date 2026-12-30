"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Brand, home } from "../../_components/common";
import { LinkForm } from "../../_components/LinkForm";

export default function AddPage() {
  const params = useSearchParams();
  const [saved, setSaved] = useState("");
  const router = useRouter();
  useEffect(() => {
    if (!saved || !params.has("url")) return;
    const timer = setTimeout(() => window.close(), 1800);
    return () => clearTimeout(timer);
  }, [saved, params]);
  return (
    <main className="page" id="reading">
      <div className="add-page mx-auto mt-8 mb-[55px] w-[89%] max-w-[480px]">
        <Brand />
        <h1>{saved ? "Link saved" : "Save link"}</h1>
        {saved ? (
          <Link className="primary" href={home}>
            Go to library
          </Link>
        ) : (
          <LinkForm
            initialUrl={params.get("url") ?? ""}
            initialTitle={params.get("title") ?? ""}
            close={() => {
              if (params.has("url")) window.close();
              router.replace(home);
            }}
            onSaved={setSaved}
          />
        )}
      </div>
    </main>
  );
}
