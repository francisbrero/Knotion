"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { usePathname, useSearchParams } from "next/navigation";
import { productName, tagline } from "~/lib/brand";
import { Brand, HelpLinks } from "../common";

export function SignIn() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const params = useSearchParams();
  const path = usePathname();
  const landing = path === "/";
  async function enter() {
    setPending(true);
    try {
      const callback = new URL(window.location.href);
      callback.searchParams.delete("error");
      await signIn("google", {
        callbackUrl: callback.pathname === "/" ? "/dashboard" : callback.href,
      });
    } catch {
      setFailed(true);
      setPending(false);
    }
  }
  return (
    <main className="stacked:grid-cols-[1fr] stacked:grid-rows-[auto_1fr] grid min-h-screen grid-cols-[45%_55%] supports-[height:100dvh]:min-h-dvh">
      <section className="entry stack stacked:px-[7vw] stacked:pt-[29px] stacked:pb-[52px] items-center px-[6vw] pt-[47px] pb-[100px]">
        <Brand />
        <div className="entry-main my-auto w-full max-w-[396px]">
          <h1>{landing ? tagline : `Sign in to ${productName}`}</h1>
          <p>
            {landing
              ? "Highlight a passage in an article and invite friends to discuss it right there."
              : path.startsWith("/invite/")
                ? "Use the Google account that received your invitation."
                : "Use your Google account to save articles and discuss highlights with friends."}
          </p>
          <button
            className="google h-[51px] w-full border border-[#afaca0]"
            onClick={enter}
            disabled={pending}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              aria-hidden="true"
              width="18"
              height="18"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {pending ? "Opening Google…" : "Sign in with Google"}
          </button>
          {(failed || params.get("error")) && (
            <p role="alert" className="error">
              Sign-in didn’t finish. Please try again.
            </p>
          )}
          <div className="mt-6">
            <HelpLinks />
          </div>
        </div>
      </section>
      <aside className="row stacked:px-[6vw] stacked:py-[34px] justify-center bg-[#efe7d7] p-12">
        <div className="leaf max-w-[480px] border-y border-[#777568] pt-[15px] pb-[22px]">
          <div className="text-fine font-[580] tracking-[0.12em] uppercase">
            Design studio
          </div>
          <blockquote>
            “Nothing must be arbitrary or left to chance.{" "}
            <mark>
              Care and accuracy in the design process show respect towards the
              user.
            </mark>
            ”
          </blockquote>
          <a
            className="text-note stacked:text-caption text-[#655c4a] hover:underline"
            href="https://www.vitsoe.com/us/about/good-design"
            target="_blank"
            rel="noopener noreferrer"
          >
            Dieter Rams &nbsp; · &nbsp; Ten principles for good design
          </a>
        </div>
      </aside>
    </main>
  );
}
