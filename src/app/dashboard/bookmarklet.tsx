"use client";
import { useEffect, useRef } from "react";
import { Bookmark } from "lucide-react";

export function Bookmarklet() {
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
    <details className="shortcuts">
      <summary>Save from your browser</summary>
      <p>
        Highlight passages with the Knotion Chrome extension, or drag this link
        to your bookmarks bar to save a page.
      </p>
      <a
        className="secondary"
        ref={ref}
        draggable
        onClick={(e) => e.preventDefault()}
      >
        <Bookmark size={16} />
        Save to Knotion
      </a>
    </details>
  );
}
