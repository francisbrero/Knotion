import type { ReactNode } from "react";
import { Brand, HelpLinks } from "../_components/common";

export default function InfoLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1000px] px-[6vw] xl:px-9">
      <header className="row border-hair flex-wrap justify-between gap-5 border-b py-6">
        <Brand href="/" />
        <HelpLinks />
      </header>
      <main className="compact:pt-10 mx-auto max-w-[660px] pt-16 pb-24">
        <article className="info-page text-mid text-[16px] leading-[1.65]">
          {children}
        </article>
      </main>
    </div>
  );
}
