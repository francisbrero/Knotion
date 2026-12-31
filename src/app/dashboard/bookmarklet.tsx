"use client";
import { useEffect, useRef } from "react";
import { Bookmark } from "lucide-react";
import { productName } from "~/lib/brand";
import { ChromeExtensionLink } from "../_components/common";

export function SaveBookmark() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    // Set the drag target only after mount. No user input is interpolated into the code.
    const url = JSON.stringify(window.location.origin + "/dashboard/add?url=");
    ref.current?.setAttribute(
      "href",
      `javascript:(()=>{window.open(${url}+encodeURIComponent(location.href)+'&title='+encodeURIComponent(document.title),'_blank','popup,noopener,width=600,height=700')})()`,
    );
  }, []);
  return (
    <a
      className="secondary"
      ref={ref}
      draggable
      onClick={(e) => e.preventDefault()}
    >
      <Bookmark size={16} />
      Save to {productName}
    </a>
  );
}

export function Bookmarklet() {
  return (
    <details className="shortcuts">
      <summary>Save from your browser</summary>
      <p>
        <span>
          Highlight passages with the <ChromeExtensionLink />, or drag the
          button below to your bookmarks bar to save a page.
        </span>
      </p>
      <SaveBookmark />
    </details>
  );
}
