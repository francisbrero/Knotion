"use strict";(()=>{async function A(o){try{let e=await chrome.runtime.sendMessage(o);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{error:"This link changed. Reopen Knotion to check who can see it."};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:"Couldn\u2019t reach Knotion. Check your connection and try again."}}var I="http://localhost:3000/dashboard";function D({id:o,focus:e}){return I+"/"+encodeURIComponent(o)+(e?"?focus="+encodeURIComponent(e):"")}function U(o,e,n){o.replaceChildren(new Option("No collection",""));for(let t of e){let i=t.name+(t.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,t.id))}o.onchange=()=>{let t=e.find(i=>i.id===o.value);n.textContent=t?.shared?"Shared with "+t.name:"Only you"},o.onchange()}function Y(o){let e=[];for(let n=o;n&&n!==document;n=n.parentNode){let t=1;for(let a=n.previousSibling;a;a=a.previousSibling)a.nodeName===n.nodeName&&t++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();e.unshift(i+"["+t+"]")}return"/"+e.join("/")}function F(o){return{startContainer:Y(o.startContainer),startOffset:o.startOffset,endContainer:Y(o.endContainer),endOffset:o.endOffset}}function B(o){let e=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function j(o,e){try{let i=JSON.parse(o),a=B(i.startContainer),s=B(i.endContainer);if(a&&s){let d=document.createRange();if(d.setStart(a,i.startOffset),d.setEnd(s,i.endOffset),!d.collapsed&&(!e||d.toString().trim()===e))return d}}catch{}if(!e||!document.body)return;let n=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),t;for(;n.nextNode();){let i=n.currentNode;if(i.parentElement?.closest("script,style,textarea,[contenteditable]"))continue;let a=i.nodeValue??"",s=a.indexOf(e);if(!(s<0)){if(t||a.lastIndexOf(e)!==s)return;t=document.createRange(),t.setStart(i,s),t.setEnd(i,s+e.length)}}return t}var q=`:host {
  all: initial;
  color-scheme: light;
}
* {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
.panel,
.tool,
.toast,
.tooltip {
  position: fixed;
  z-index: 2147483647;
  box-sizing: border-box;
  text-align: left;
  font:
    normal 14px/1.45 KnotionSans,
    Arial,
    sans-serif;
  color: #282620;
  background: #faf8f2;
  border-radius: 14px;
  border: 1px solid #dedacf;
  box-shadow:
    0 12px 45px #2d24131c,
    0 2px 6px #2d24130d;
  overflow-wrap: anywhere;
}
.panel {
  width: min(392px, calc(100vw - 24px));
  right: clamp(12px, 4vw, 72px);
  top: 50%;
  transform: translateY(-50%);
  max-height: calc(100vh - 32px);
  overflow: auto;
  overscroll-behavior: contain;
}
.panel.left {
  right: auto;
  left: clamp(12px, 4vw, 72px);
}
header,
footer,
.brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
header {
  background: #f5f2e9;
  border-bottom: 1px solid #dedad0;
  padding: 13px 18px 13px 22px;
}
.brand {
  gap: 6px;
  font:
    650 21px/1 KnotionSerif,
    Georgia,
    serif;
  letter-spacing: -1.1px;
}
img {
  width: 21px;
  height: 21px;
}
form {
  padding: 21px 22px 22px;
}
h2,
label {
  font-size: 13px;
  font-weight: 600;
  display: block;
  margin: 0;
}
label {
  margin-top: 18px;
}
blockquote {
  margin: 14px 0 8px;
  border-left: 3px solid #edbc43;
  padding: 0 0 0 13px;
  max-height: 27vh;
  overflow: auto;
  white-space: pre-wrap;
  font:
    440 21px/1.34 KnotionSerif,
    Georgia,
    serif;
  letter-spacing: -0.27px;
}
small,
p {
  color: #686458;
  font-size: 12px;
  margin: 0;
}
p[role="alert"] {
  color: #a3321f;
  margin: 13px 0;
}
button,
.action,
.tool {
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  background: #292821;
  color: #fffdfa;
  font:
    500 13px/1.2 KnotionSans,
    Arial,
    sans-serif;
  padding: 0 14px;
  min-height: 38px;
  white-space: nowrap;
}
button:hover,
.action:hover,
.tool:hover {
  background: #464339;
}
button:disabled {
  opacity: 0.55;
  cursor: default;
}
.close {
  min-height: 30px;
  width: 30px;
  font-weight: 400;
  font-size: 20px;
  color: #585549;
  background: none;
  padding: 0;
}
.close:hover {
  background: #e5e1d6;
}
select,
textarea {
  width: 100%;
  padding: 10px 12px;
  margin: 6px 0 0;
  border: 1px solid #c8c3b7;
  background: transparent;
  color: inherit;
  border-radius: 6px;
  display: block;
  font:
    400 14px/1.5 KnotionSans,
    Arial,
    sans-serif;
}
textarea {
  min-height: 70px;
  resize: vertical;
}
select {
  cursor: pointer;
}
footer {
  margin-top: 22px;
}
a {
  color: #ae3a1e;
  font-weight: 500;
  text-decoration: none;
}
.action {
  display: inline-flex;
  align-items: center;
}
:focus-visible {
  outline: 2px solid #b44324;
  outline-offset: 3px;
}
.tool {
  display: flex;
  align-items: center;
  gap: 7px;
  box-shadow: 0 3px 14px #100b0626;
}
.tool::before {
  content: "";
  width: 12px;
  height: 6px;
  background: #fbe194;
  transform: skew(-18deg);
}
.toast {
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 16px;
  border-radius: 8px;
  display: flex;
  gap: 16px;
  width: max-content;
  max-width: calc(100vw - 24px);
}
.tooltip {
  padding: 9px 12px;
  font-size: 13px;
  border-radius: 6px;
  width: max-content;
  max-width: min(300px, 80vw);
  max-height: 9em;
  overflow: hidden;
  pointer-events: none;
}
@media (max-width: 480px) {
  .panel,
  .panel.left {
    left: 12px;
    right: 12px;
    width: auto;
    top: auto;
    transform: none;
    bottom: 12px;
  }
  form {
    padding: 16px;
  }
  textarea,
  select {
    font-size: 16px;
  }
}
`;var g=document.createElement("div"),m=g.attachShadow({mode:"closed"}),J=new CSSStyleSheet;J.replaceSync(q);m.adoptedStyleSheets=[J];g.style.setProperty("all","initial","important");g.style.setProperty("display","contents","important");var x=new Map,C=location.href,v,h,E,u,V=!1;function r(o,e,n,t){let i=document.createElement(o);return t&&(i.className=t),n&&(i.textContent=n),e.appendChild(i),i}function T(){if(g.isConnected||document.documentElement.appendChild(g),!V){V=!0;for(let[o,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+e+".woff2"),t=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(t),t.load().catch(()=>{})}}}function $(o,e,n,t){let i=r("a",o,e,t);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function Q(o,e){T(),m.querySelector(".toast")?.remove();let n=r("div",m,o,"toast");n.setAttribute("role","status"),e&&$(n,"View in Knotion \u2197",e),setTimeout(()=>n.remove(),5e3)}function P(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...x.keys()))}function w(){E=void 0,h?.remove(),h=void 0,v?.remove(),v=void 0,u?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}async function ne(o){w(),T();let e=o,n=C,t=r("aside",m,"","panel");h=t,t.setAttribute("role","dialog"),t.setAttribute("aria-label","Save a highlight to Knotion");let i=r("header",t),a=r("div",i,"","brand"),s=r("img",a);s.alt="",s.src=chrome.runtime.getURL("icons/icon48.png"),a.append("Knotion");let d=r("button",i,"\xD7","close");d.setAttribute("aria-label","Close"),d.onclick=w;let c=r("form",t);r("h2",c,"Highlight");let K=r("blockquote",c);r("p",c,"Select a different phrase on the page to change the highlight.");let ee=r("label",c,"Add a note"),f=r("textarea",ee);f.maxLength=1e4,f.rows=2,f.placeholder="What stood out?";let M=r("label",c,"Collection"),k=r("select",M);M.hidden=!0;let y=r("p",c);y.setAttribute("role","alert"),y.hidden=!0;let z=r("footer",c),R=r("small",z,"Checking your library\u2026"),p=r("button",z,"Save highlight");p.disabled=!0;let O=!1,H,_=l=>{y.hidden=!1,y.textContent=l};E=l=>{if(O)return;e=l,K.textContent=l.toString().trim();let S=l.getBoundingClientRect();t.classList.toggle("left",S.left+S.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(l))},E(e),window.getSelection()?.removeAllRanges(),f.focus({preventScroll:!0});function W(){R.textContent="Sign in, then reopen the highlight.",p.hidden=!0,$(z,"Sign in \u2197",I,"action")}let b=await A({type:"prepare",url:n});if(h===t){if(b.login)return W();if(b.error){R.textContent="",_(b.error);return}if(H=b.data.id,H){let l=b.data.shared;R.textContent=l.length?"Shared with "+l.join(", "):"Only you",X(n)}else M.hidden=!1,U(k,b.data.choices,R);p.disabled=!1,c.onsubmit=async l=>{if(l.preventDefault(),O)return;if(location.href!==n||e.toString().trim()!==K.textContent){_("This page changed. Select the passage again.");return}O=f.disabled=k.disabled=p.disabled=!0,y.hidden=!0,p.textContent="Saving\u2026";let S=f.value.trim(),L=await A({type:"highlight",url:n,title:document.title,quote:K.textContent,text:S,range:F(e),collectionId:k.value||null,linkId:H});if(O=f.disabled=k.disabled=p.disabled=!1,p.textContent="Save highlight",L.login)return W();if(L.error)return _(L.error);h===t&&w(),location.href===n&&(x.set(e,S),P(),Q("Highlight saved",D(L.data)))}}}function Z(o,e,n){let t=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(e,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,t)+"px"}function G(o){if(!o.isTrusted||o.target===g)return;v?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=e.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){Q("Choose a passage shorter than 20,000 characters.");return}if(E)return E(n);let t=n.getBoundingClientRect();T();let i=r("button",m,"Highlight","tool");v=i;let a=o instanceof MouseEvent?o.clientX:t.left;Z(i,a-i.offsetWidth/2,t.top>54?t.top-48:t.bottom+8),i.onmousedown=s=>s.preventDefault(),i.onclick=()=>void ne(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}async function X(o){let e=await A({type:"restore",url:o});if(!(location.href!==o||!e.data)){for(let n of e.data){let t=j(n.rangeSelector,n.quote);t&&!Array.from(x.keys()).some(i=>i.startContainer===t.startContainer&&i.startOffset===t.startOffset&&i.endContainer===t.endContainer&&i.endOffset===t.endOffset)&&x.set(t,n.text)}P()}}function N(){location.href!==C&&(C=location.href,w(),x.clear(),P(),X(C))}if(location.origin!=="http://localhost:3000"){document.addEventListener("mouseup",e=>{N(),G(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&w(),e.key==="Shift"&&!h&&G(e)}),m.addEventListener("keydown",e=>{e.key==="Escape"&&w(),e.stopPropagation()}),document.addEventListener("mousedown",e=>{e.target!==g&&v?.remove()}),window.addEventListener("scroll",()=>{v?.remove(),u?.remove()},!0);let o;document.addEventListener("mousemove",e=>{if(!(!x.size||h)){for(let[n,t]of x)if(t&&Array.from(n.getClientRects()).some(i=>e.clientX>=i.left&&e.clientX<=i.right&&e.clientY>=i.top&&e.clientY<=i.bottom)){if(o===n&&u?.isConnected)return;o=n,u?.remove(),T(),u=r("div",m,t,"tooltip"),Z(u,e.clientX+10,e.clientY+18);return}u?.remove()}}),window.addEventListener("popstate",N),window.addEventListener("hashchange",N),window.navigation?.addEventListener("navigatesuccess",N),X(C)}})();
