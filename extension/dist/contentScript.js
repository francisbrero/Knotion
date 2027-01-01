"use strict";(()=>{var A="HighlightClub";var Je=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function Qe(o){let e=(o.split("=")[0]??"").toLowerCase();return e.startsWith("utm_")||Je.has(e)}var Ae=o=>o.split("&").filter(e=>e&&!Qe(e)).join("&");function He(o){let e=new URL(o);e.search=Ae(e.search.slice(1));let[n="",...t]=e.hash.split("?"),i=Ae(t.join("?")),a=/^#!|\//.test(n)||i;return e.hash=a?n+(i&&"?"+i):"",e.href}async function H(o){try{let e=await chrome.runtime.sendMessage(o);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:`This link changed. Reopen ${A} to check who can see it.`};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:`Couldn\u2019t reach ${A}. Check your connection and try again.`}}var le=(o,e)=>o+" "+e+(o===1?"":"s"),de="http://localhost:3000/dashboard";function ne({id:o,focus:e}){return de+"/"+encodeURIComponent(o)+(e?"?focus="+encodeURIComponent(e):"")}function Ie(o,e,n){o.replaceChildren(new Option("No collection",""));for(let t of e){let i=t.name+(t.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,t.id))}o.onchange=()=>{let t=e.find(i=>i.id===o.value);n.textContent=t?.shared?"Shared with "+t.name:"Only you"},o.onchange()}var I=8,oe=4,Ze=8,et=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(o=>"[role="+o+"]")].join(),tt="iframe,embed,object,video",_e=o=>o.width>innerWidth/2&&o.height>innerHeight/2;function Pe(o){let e=o.getRootNode();return o.parentElement??(e instanceof ShadowRoot?e.host:null)}function nt(o){if(getComputedStyle(o).cursor!=="pointer")return!1;let e=o;for(let n=Pe(o);n&&getComputedStyle(n).cursor==="pointer";n=Pe(n))e=n;return!e.contains(document.body)&&!_e(e.getBoundingClientRect())}function Ne(o,e,n,t=[]){for(let i of o.querySelectorAll("*")){if(i===n)continue;let a=i instanceof HTMLElement&&chrome.dom.openOrClosedShadowRoot(i);a&&Ne(a,e,n,t);let v=i.matches(tt),f=[...i.getClientRects()].filter(c=>c.width>0&&c.height>0&&c.bottom>0&&c.top<innerHeight&&(c.left<e||c.right>document.documentElement.clientWidth-e)&&(v||!_e(c)));!f.length||getComputedStyle(i).pointerEvents==="none"||!i.matches(et)&&!nt(i)||i.checkVisibility({checkVisibilityCSS:!0})&&t.push(...f)}return t}function Oe(o,e,n){let t=document.createElement("button"),i=document.createElement("img");i.alt="";let a=document.createElement("span"),v=document.createElement("b");t.append(i,a,v),t.className="marker",t.type="button",t.title="Drag or use the arrow keys to move";let f={right:!0,top:.5},c,k,u=!1,m=()=>Math.max(1,innerHeight-t.offsetHeight-2*I),E=r=>r?document.documentElement.clientWidth-t.offsetWidth-I:I;function w(){let r=t.offsetWidth,d=t.offsetHeight,x=Ne(document,I+r+oe,o),C=(P,G)=>{let _=E(P);return!x.some(y=>y.left<_+r+oe&&y.right>_-oe&&y.top<G+d+oe&&y.bottom>G-oe)};return(P,G,_=[1,-1])=>{for(let y=0;y<=innerHeight;y+=Ze)for(let J of _){let N=G+J*y;if(N>=I&&N<=I+m()&&C(P,N))return{right:P,y:N}}}}function h(r){c=r,t.style.visibility=r?"visible":"hidden",r&&(t.style.left=r.right?"auto":I+"px",t.style.right=r.right?I+"px":"auto",t.style.top=r.y+"px")}function L(r=!0){if(t.parentNode&&n.mount(),!t.isConnected||k&&u)return;let d=w(),x=r&&c&&d(c.right,c.y,[0]),C=I+f.top*m();h(x||d(f.right,C)||d(!f.right,C))}function R(r){f={right:r.right,top:(r.y-I)/m()},n.move(f)}let g,S=r=>()=>{g??=window.setTimeout(()=>{g=void 0,document.visibilityState==="visible"&&L()},r)},b=S(150),T=new MutationObserver(S(1e3)),j;function F(){T.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),j=window.setInterval(b,2500),window.addEventListener("scroll",b,{capture:!0,passive:!0}),window.addEventListener("resize",b)}function q(){T.disconnect(),window.removeEventListener("scroll",b,{capture:!0}),window.removeEventListener("resize",b),window.clearInterval(j),window.clearTimeout(g),g=void 0,k=void 0,c=void 0,t.remove()}return t.onpointerdown=r=>{r.button===0&&(u=!1,k={x:r.clientX,y:r.clientY},t.setPointerCapture(r.pointerId))},t.onpointermove=r=>{k&&(Math.hypot(r.clientX-k.x,r.clientY-k.y)>4&&(u=!0),u&&(t.style.right="auto",t.style.left=r.clientX-t.offsetWidth/2+"px",t.style.top=r.clientY-t.offsetHeight/2+"px"))},t.onpointerup=r=>{if(k=void 0,!u)return;let d=r.clientY-t.offsetHeight/2;R({right:r.clientX>innerWidth/2,y:Math.min(I+m(),Math.max(I,d))}),L(!1)},t.onpointercancel=()=>{k=void 0,u=!1,L(!1)},t.onclick=()=>{u?u=!1:n.open()},t.onkeydown=r=>{if(u=!1,!c||!r.key.startsWith("Arrow")||r.altKey||r.ctrlKey||r.metaKey||r.shiftKey)return;let d=w(),x;r.key==="ArrowUp"?x=d(c.right,c.y-24,[-1]):r.key==="ArrowDown"?x=d(c.right,c.y+24,[1]):r.key==="ArrowLeft"?x=d(!1,c.y):x=d(!0,c.y),r.preventDefault(),x&&(h(x),R(x))},{remove:q,focus:()=>t.focus({preventScroll:!0}),show({comments:r,unread:d},x){let C=!x||x.right===f.right&&x.top===f.top;x&&(f=x),a.textContent=String(r),v.textContent=d>99?"99+":String(d),v.hidden=!d,t.setAttribute("aria-label",le(r,"comment")+(d?`, ${d} unread`:"")+". Open discussions on this page"),t.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),e.prepend(t),F()),L(C)}}}function De(o){let e=[];for(let n=o;n&&n!==document;n=n.parentNode){let t=1;for(let a=n.previousSibling;a;a=a.previousSibling)a.nodeName===n.nodeName&&t++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();e.unshift(i+"["+t+"]")}return"/"+e.join("/")}function qe(o){return{startContainer:De(o.startContainer),startOffset:o.startOffset,endContainer:De(o.endContainer),endOffset:o.endOffset}}function ze(o){let e=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function ot(o,e){try{let n=JSON.parse(o),t=ze(n.startContainer),i=ze(n.endContainer);if(!t||!i)return;let a=document.createRange();if(a.setStart(t,n.startOffset),a.setEnd(i,n.endOffset),!a.collapsed&&(!e||a.toString().trim()===e))return a}catch{}}function it(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],n="";for(;o.nextNode();){let t=o.currentNode;if(t.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){n+="\0";continue}t.nodeValue&&(e.push({node:t,offset:n.length}),n+=t.nodeValue)}return{text:n,nodes:e}}function Ke(){let o;return({rangeSelector:e,quote:n,rangeStart:t,rangeEnd:i})=>{if(e){let h=ot(e,n);if(h)return h}if(!n||!document.body)return;o??=it();let{text:a,nodes:v}=o,f=a.indexOf(n);if(f<0||a.lastIndexOf(n)!==f)return;let c=!e&&t!=null&&i!=null&&t>=0&&t<i&&i<=n.length,k=f+(c?t:0),u=f+(c?i:n.length),m=v.findLast(h=>h.offset<=k),E=v.findLast(h=>h.offset<u);if(!m||!E)return;let w=document.createRange();return w.setStart(m.node,k-m.offset),w.setEnd(E.node,u-E.offset),w}}var We=`:host {
  all: initial;
  color-scheme: light;
}
* {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
.marker,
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
  letter-spacing: -0.045em;
}
img {
  width: 21px;
  height: 21px;
}
form {
  padding: 21px 22px 22px;
}
h2,
legend,
label {
  font-size: 13px;
  font-weight: 600;
  display: block;
  margin: 0;
}
label {
  margin-top: 18px;
}
fieldset {
  padding: 0;
  margin: 18px 0 0;
  border: none;
  min-width: 0;
}
fieldset label {
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid #d9d5c8;
  border-radius: 6px;
  font-weight: 450;
  margin-top: 6px;
  padding: 8px 10px;
  cursor: pointer;
}
fieldset label:has(:checked) {
  background: #f7ede2;
  border-color: #c66c4c;
}
fieldset label:has(:disabled) {
  color: #706e63;
  cursor: default;
}
fieldset input,
.review input {
  accent-color: #ad4123;
  margin: 0;
  flex-shrink: 0;
}
.review {
  display: flex;
  gap: 8px;
  color: #953721;
  cursor: pointer;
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
.marker {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 9px 0 7px;
  border-radius: 17px;
  box-shadow: 0 2px 10px #2d241326;
  cursor: grab;
  touch-action: none;
  user-select: none;
  font-weight: 600;
}
.marker:hover {
  background: #f1eee4;
}
.marker:active {
  cursor: grabbing;
}
.marker img {
  width: 18px;
  height: 18px;
  pointer-events: none;
}
.marker b,
.thread-item b {
  border-radius: 9px;
  padding: 2px 6px;
  font-size: 11px;
  background: #ad4123;
  color: #fff;
}
.discussions {
  padding: 21px 22px 22px;
}
.thread-item {
  display: block;
  width: 100%;
  margin-top: 10px;
  padding: 10px 12px;
  text-align: left;
  white-space: normal;
  color: #282620;
  background: transparent;
  border: 1px solid #d9d5c8;
}
.thread-item:hover {
  background: #f1eee4;
}
.thread-item q,
.thread-item span {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.4;
}
.thread-item small {
  display: block;
  margin: 5px 0;
  font-weight: 400;
}
.hide-marker {
  justify-content: flex-start;
}
.quiet {
  background: none;
  color: #686458;
  padding: 0;
  min-height: 24px;
}
.quiet:hover {
  background: none;
  text-decoration: underline;
}
@media print {
  .marker {
    display: none;
  }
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
.tooltip strong {
  color: #a33720;
  font-weight: 580;
}
.thread-status {
  margin-top: 16px;
}
.thread {
  max-height: 26vh;
  overflow: auto;
  white-space: pre-wrap;
}
.byline,
.reply-target {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  margin-top: 14px;
}
.byline a {
  min-width: 0;
  overflow-wrap: anywhere;
  font-weight: 600;
  color: inherit;
}
.byline a:hover,
.byline button:hover {
  text-decoration: underline;
}
.byline span,
.reply-target span {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  color: #686458;
}
.byline button {
  flex-shrink: 0;
  margin-left: auto;
  background: none;
  color: #a33720;
  min-height: 24px;
  padding: 0 3px;
}
.thread:not(.can-reply) .byline button {
  display: none;
}
.reply-target {
  padding-left: 9px;
  border-radius: 5px;
  background: #f1eee4;
}
.reply-target .close {
  margin-left: auto;
  flex-shrink: 0;
}
.reply-target:not([hidden]) + label {
  margin-top: 8px;
}
.thread p,
.tooltip p {
  color: #484537;
  font-size: 14px;
  margin-top: 3px;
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
`;var $=document.createElement("div"),U=$.attachShadow({mode:"closed"}),Ue=new CSSStyleSheet;Ue.replaceSync(We);U.adoptedStyleSheets=[Ue];$.style.setProperty("all","initial","important");$.style.setProperty("display","contents","important");var X=new Map,D=()=>He(location.href),Z=D(),ie,ce=!1,ke,ee,M,je,re,O,Ye=!1;function s(o,e,n,t){let i=document.createElement(o);return t&&(i.className=t),n&&(i.textContent=n),e.appendChild(i),i}function te(){if($.isConnected||document.documentElement.appendChild($),!Ye){Ye=!0;for(let[o,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+e+".woff2"),t=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(t),t.load().catch(()=>{})}}}function ue(o,e,n,t){let i=s("a",o,e,t);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function B(o,e){te(),U.querySelector(".toast")?.remove();let n=s("div",U,o,"toast");n.setAttribute("role","status"),e&&ue(n,`View in ${A} \u2197`,e),setTimeout(()=>n.remove(),5e3)}function Se(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...X.keys()))}var se=Oe($,U,{mount:te,open:()=>{let o=M?.querySelectorAll("textarea")??[];ke?.size||[...o].some(e=>e.value.trim())?B("Send your draft or close it first."):at()},move:o=>void H({type:"marker",url:location.href,place:o})});function z(){window.clearInterval(je),re=void 0,ie=void 0,ke=void 0,ce=!1,M?.remove(),M=void 0,ee?.remove(),ee=void 0,O?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function Fe(){let o=ce;z(),o&&se.focus()}function Ce(o){z(),te();let e=s("aside",U,"","panel");M=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",o);let n=s("header",e),t=s("div",n,"","brand"),i=s("img",t);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),t.append(A);let a=s("button",n,"\xD7","close");return a.setAttribute("aria-label","Close"),a.onclick=Fe,e}function ve(o,e,n,t){let i=s("label",o),a=s("input",i);return a.name="destination",a.type="radio",a.checked=n,a.onchange=()=>{a.checked&&t()},s("span",i,e),a}async function st(o){let e=o,n=Z,t=Ce(`Save a highlight to ${A}`),i=s("form",t);s("h2",i,"Highlight");let a=s("blockquote",i);s("p",i,"Select a different phrase on the page to change the highlight.");let v=s("label",i,"Add a note"),f=s("textarea",v);f.maxLength=1e4,f.rows=2,f.placeholder="What stood out?";let c=s("fieldset",i);s("legend",c,"Save to"),c.hidden=!0;let k=s("label",i,"Collection"),u=s("select",k);k.hidden=!0;let m=s("p",i);m.setAttribute("role","alert"),m.hidden=!0;let E=s("footer",i),w=s("small",E,"Checking your library\u2026"),h=s("button",E,"Save highlight");h.disabled=!0;let L=!1,R,g=r=>{m.hidden=!1,m.textContent=r};re=r=>{if(L)return;e=r,a.textContent=r.toString().trim();let d=r.getBoundingClientRect();t.classList.toggle("left",d.left+d.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(r))},re(e),window.getSelection()?.removeAllRanges(),f.focus({preventScroll:!0});function S(){w.textContent="Sign in, then reopen the highlight.",h.hidden=!0,ue(E,"Sign in \u2197",de,"action")}let b=await H({type:"prepare",url:location.href});if(M!==t)return;if(b.login)return S();if(b.error){w.textContent="",g(b.error);return}let{personal:T,discussions:j,choices:F}=b.data;(T||j.length)&&W(),T||Ie(u,F,w);let q=r=>{R=r,k.hidden=!!R,R?w.textContent=R.audience:u.dispatchEvent(new Event("change"))};if(j.length){c.hidden=!1,ve(c,"My library",!0,()=>q(T));for(let r of j){let d=ve(c,"Shared by "+(r.owner??"a reader")+(r.canComment?"":" \xB7 View only"),!1,()=>q(r));d.disabled=!r.canComment}}q(T),h.disabled=!1,i.onsubmit=async r=>{if(r.preventDefault(),L)return;if(D()!==n||e.toString().trim()!==a.textContent){g("This page changed. Select the passage again.");return}L=f.disabled=u.disabled=c.disabled=h.disabled=!0,m.hidden=!0,h.textContent="Saving\u2026";let d=f.value.trim(),x=qe(e),C=await H({type:"highlight",url:location.href,title:document.title,quote:a.textContent,text:d,range:x,collectionId:!R&&u.value?u.value:null,linkId:R?.id,shared:R?.shared??!!F.find(P=>P.id===u.value)?.shared});if(L=f.disabled=u.disabled=c.disabled=h.disabled=!1,h.textContent="Save highlight",C.login)return S();if(C.error)return g(C.error);M===t&&z(),D()===n&&(X.set(e,{text:d,quote:a.textContent,id:C.data.focus,linkId:C.data.id,author:C.data.author,owner:R&&R!==T?R.owner??"a reader":null}),Se(),B("Highlight saved",ne(C.data)),W())}}async function at(){let o=Z,e=Ce("Discussions on this page");ce=!0;let n=s("div",e,"","discussions"),t=s("h2",n,"Discussions on this page");t.tabIndex=-1,t.focus({preventScroll:!0});let i=s("p",n,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let a=s("div",n),v=s("footer",n,"","hide-marker");v.hidden=!0;for(let[m,E]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])s("button",v,m,"quiet").onclick=async()=>{let w=await H({type:"marker",url:location.href,hide:E});if(w.error)return B(w.error);se.remove(),M===e&&z(),B("Marker hidden. Use the toolbar button to show it again.")};let f,c=[],k=0,u=async m=>{let E=++k;c.some(g=>!m.includes(g))&&(c=[],f=void 0,a.replaceChildren(),i.hidden=!1,i.textContent="Loading discussions\u2026");let w=await H({type:"discussions",url:location.href});if(M!==e||o!==D()||E!==k)return;if(v.hidden=!1,w.login||w.error){f===void 0&&(i.textContent=w.error??`Sign in to ${A} to view discussions.`);return}let h=JSON.stringify(w.data);if(h===f)return;f=h;let L=w.data;c=L.map(g=>g.linkId),i.hidden=L.length>0,i.textContent="No discussions yet. Select a passage on the page to start one.";let R=a.contains(U.activeElement);a.replaceChildren();for(let g of L){let S=s("button",a,"","thread-item"),b=g.author.name??"Reader";g.note?s("span",S,g.text||"Page note"):s("q",S,g.quote??"Saved selection"),s("small",S,[g.note?"Page note by "+b:b,g.owner&&"Shared by "+g.owner,le(g.comments,"comment")].filter(Boolean).join(" \xB7 ")),g.unread&&s("b",S,g.unread+" unread"),S.onclick=()=>{fe([g]),ce=!0}}R&&t.focus({preventScroll:!0})};ie=m=>void u(m),await u([])}async function fe(o,e=0,n=new Map){let t=o[e];if(!t)return;let i=Z,a=t.note?"page note":"highlight",v=t.note?"Page note":"Highlight discussion",f=Ce(v),c=new Map,k=l=>{for(let p of o.filter(Q=>!l.includes(Q)))n.delete(p.id),c.get(p)?.remove();o=l,l.length?l.includes(t)?l.length===1?h.remove():L.textContent=w():fe(l,0,n):z()};ie=l=>k(o.filter(p=>l.includes(p.linkId))),ke=n;let u=s("form",f),m={linkId:t.linkId,focus:t.id},E=new Set;s("h2",u,v);let w=()=>"Overlapping highlights ("+o.length+")",h=s("fieldset",u),L=s("legend",h,w());for(let l of o){let p=ve(h,(l.owner?"Shared by "+l.owner:"My library")+" \xB7 "+(l.text||l.quote||"Highlight").slice(0,60),l===t,()=>void fe(o,o.indexOf(l),n));c.set(l,p.parentElement)}o.length===1&&h.remove(),t.note||s("blockquote",u,t.quote??"Saved selection");let R=ue(u,`Open discussion in ${A} \u2197`,ne({id:t.linkId,focus:t.id})),g=u.querySelector("input:checked");g?g.focus():R.focus({preventScroll:!0});let S=s("p",u,"Loading discussion\u2026","thread-status");S.setAttribute("role","status");let b=s("div",u,"","thread");b.setAttribute("role","log");let T=s("div",u,"","reply-target");T.hidden=!0;let j=s("span",T),F=s("button",T,"\xD7","close");F.type="button",F.setAttribute("aria-label","Reply to the "+a+" instead");let q=s("label",u),r=s("span",q,"Reply to this "+a),d=s("textarea",q);d.maxLength=1e4,d.rows=2,d.placeholder="Write a reply\u2026",d.value=n.get(t.id)?.text??"";let x=s("label",u,"","review"),C=s("input",x);C.type="checkbox",x.append(" This article is now shared. Allow invited readers to see this draft.");let P=s("footer",u),G=s("small",P),_=s("button",P,"Send reply");_.disabled=q.hidden=P.hidden=x.hidden=!0;let y,J=n.get(t.id)?.parentId,N=!1,ae=()=>{if(!y)return;let l=y.shared&&n.get(t.id)?.startedPrivate;l||(C.checked=!1),x.hidden=!l||!y.canComment,q.hidden=P.hidden=!y.canComment&&!d.value,_.disabled=N||!y.canComment||!d.value.trim()||!!l&&!C.checked,G.textContent=y.canComment?y.audience:"You have view-only access."};C.onchange=ae;let Ee=()=>{y&&(d.value?n.set(t.id,{text:d.value,parentId:J,startedPrivate:!y.shared||!!n.get(t.id)?.startedPrivate}):n.delete(t.id),ae())};d.oninput=Ee;function Re(){let l=y?.comments.find(p=>p.id===J);T.hidden=!l,r.textContent=l?"Your reply":"Reply to this "+a,j.textContent=l?"Replying to "+(l.name??"Reader")+" \xB7 "+l.text:""}function Le(l){N||(J=l,Re(),Ee(),d.focus())}F.onclick=()=>Le(),d.onkeydown=l=>{l.key==="Enter"&&(l.metaKey||l.ctrlKey)&&(l.preventDefault(),u.requestSubmit())};let he=!1;async function ge(){if(he||N||i!==D())return;he=!0;let l=await H({type:"thread",url:location.href,...m});if(he=!1,M!==f||i!==D()||N)return;if(l.login||l.changed){B(l.error??`Sign in to ${A} to view this discussion.`,de),k(l.login?[]:o.filter(V=>V!==t)),W();return}if(l.error){S.hidden=!1,S.textContent=l.error;return}let p=l.data;b.classList.toggle("can-reply",p.canComment&&p.shared);let Q=y?.comments??[],Y=Q.every((V,me)=>V.id===p.comments[me]?.id);if(!Y||Q.length!==p.comments.length){let V=!y||b.scrollHeight-b.clientHeight-b.scrollTop<12;Y||b.replaceChildren();let me=new Map(p.comments.map(K=>[K.id,K]));for(let K of p.comments.slice(Y?Q.length:0)){let be=s("div",b,"","byline"),Me=K.name??"Reader",Ge=ue(be,Me+" \u2197",ne({id:m.linkId,focus:K.id}));Ge.title=`Open this comment in ${A}`;let Te=K.parentId&&K.parentId!==m.focus&&me.get(K.parentId);Te&&s("span",be,"to "+(Te.name??"Reader"));let xe=s("button",be,"Reply");xe.type="button",xe.setAttribute("aria-label","Reply to "+Me),xe.onclick=()=>Le(K.id),s("p",b,K.text)}V&&(b.scrollTop=b.scrollHeight)}y=p,Re(),S.hidden=p.canComment||!!d.value,S.textContent="You have view-only access.",ae(),Ve(p)}async function Ve(l){if(document.visibilityState!=="visible")return;let p=l.unread.filter(Y=>!E.has(Y));for(let Y of[m.focus,...l.comments.map(V=>V.id)])E.add(Y);if(!p.length)return;if((await H({type:"read",url:location.href,commentIds:p})).data)W();else for(let Y of p)E.delete(Y)}je=window.setInterval(()=>{document.visibilityState==="visible"&&ge()},15e3),await ge(),u.onsubmit=async l=>{if(l.preventDefault(),_.disabled||!y||i!==D())return;N=_.disabled=d.disabled=!0,h.disabled=!0,_.textContent="Sending\u2026";let p=await H({type:"reply",text:d.value.trim(),parentId:J,shared:y.shared,url:location.href,...m});if(!(M!==f||i!==D())){if(p.login||p.error){S.hidden=!1,S.textContent=p.error??`Sign in to ${A} to reply.`,N=d.disabled=!1,h.disabled=!1,_.textContent="Send reply",ae(),p.changed&&ge();return}z(),B("Reply sent",ne(p.data)),W()}}}function Xe(o,e){return Array.from(o.getClientRects()).some(n=>e.clientX>=n.left&&e.clientX<=n.right&&e.clientY>=n.top&&e.clientY<=n.bottom)}function Be(o,e,n){let t=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(e,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,t)+"px"}function $e(o){if(!o.isTrusted||o.target===$)return;ee?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=e.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){B("Choose a passage shorter than 20,000 characters.");return}if(re)return re(n);let t=n.getBoundingClientRect();te();let i=s("button",U,"Highlight","tool");ee=i;let a=o instanceof MouseEvent?o.clientX:t.left;Be(i,a-i.offsetWidth/2,t.top>54?t.top-48:t.bottom+8),i.onmousedown=v=>v.preventDefault(),i.onclick=()=>void st(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var we=0;function pe(){we++,X.clear(),Se(),O?.remove(),se.remove()}async function W(){let o=++we,e=Z,n=await H({type:"restore",url:location.href});if(D()!==e||o!==we||n.error)return;let t=n.data;if(!t){pe(),ie&&z();return}X.clear(),O?.remove();let i=Ke();for(let a of t.marks){let v=i(a);v&&X.set(v,{...a,quote:v.toString().trim()})}Se(),t.settings.everywhere||t.settings.site?se.remove():(te(),se.show(t,t.settings.place)),ie?.(t.links)}function ye(){D()!==Z&&(Z=D(),z(),pe(),W())}if(location.origin==="http://localhost:3000"){let o=()=>void H({type:"sync",url:location.href});o(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&o()});let e=n=>{if(!n.isTrusted||n.button>1||!(n.target instanceof Element))return;let t=n.target.closest("a[data-knotion-original]");t&&H({type:"original",url:t.href})};document.addEventListener("click",e,!0),document.addEventListener("auxclick",e,!0)}else{chrome.runtime.onMessage.addListener((e,n)=>{n.id!==chrome.runtime.id||e.type!=="synced"||(e.switched&&(M&&B(`Your ${A} account changed.`),z(),pe()),ye(),W())}),window.addEventListener("pagehide",()=>{z(),pe()}),window.addEventListener("pageshow",e=>{e.persisted&&W()}),window.addEventListener("focus",()=>{M||W()}),document.addEventListener("mouseup",e=>{ye(),$e(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&z(),e.key==="Shift"&&!M&&$e(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])U.addEventListener(e,n=>{e==="keydown"&&n.key==="Escape"&&Fe(),n.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==$&&ee?.remove()}),window.addEventListener("scroll",()=>{ee?.remove(),O?.remove()},!0);let o;document.addEventListener("click",e=>{if(!e.isTrusted||!X.size||M||e.target===$||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let n=[...X].filter(([t])=>Xe(t,e)).map(([,t])=>t);n.length&&fe(n)}),document.addEventListener("mousemove",e=>{if(!(!X.size||M)){for(let[n,t]of X)if(Xe(n,e)){if(o===n&&O?.isConnected)return;o=n,O?.remove(),te(),O=s("div",U,void 0,"tooltip");let i=(t.author.name??"Reader")+" \xB7 Click to discuss";s("strong",O,i),t.text&&s("p",O,t.text),Be(O,e.clientX+10,e.clientY+18);return}O?.remove()}}),window.navigation.addEventListener("currententrychange",ye),W()}})();
