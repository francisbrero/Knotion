"use strict";(()=>{var A="HighlightClub";var Fe=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function Ue(o){let t=(o.split("=")[0]??"").toLowerCase();return t.startsWith("utm_")||Fe.has(t)}var Ee=o=>o.split("&").filter(t=>t&&!Ue(t)).join("&");function Re(o){let t=new URL(o);t.search=Ee(t.search.slice(1));let[n="",...e]=t.hash.split("?"),i=Ee(e.join("?"));return t.hash=/^#!|\//.test(n)?n+(i&&"?"+i):"",t.href}async function N(o){try{let t=await chrome.runtime.sendMessage(o);if(t.error==="login")return{login:!0};if(["changed","duplicate"].includes(t.error))return{changed:!0,error:`This link changed. Reopen ${A} to check who can see it.`};if(t.error==="invalid")return{error:"Open a web page to save it."};if(!t.error)return t}catch{}return{error:`Couldn\u2019t reach ${A}. Check your connection and try again.`}}var le=(o,t)=>o+" "+t+(o===1?"":"s"),ce="http://localhost:3000/dashboard";function oe({id:o,focus:t}){return ce+"/"+encodeURIComponent(o)+(t?"?focus="+encodeURIComponent(t):"")}function Le(o,t,n){o.replaceChildren(new Option("No collection",""));for(let e of t){let i=e.name+(e.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,e.id))}o.onchange=()=>{let e=t.find(i=>i.id===o.value);n.textContent=e?.shared?"Shared with "+e.name:"Only you"},o.onchange()}var O=8,ie=4,je=8,Be=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(o=>"[role="+o+"]")].join(),Ve="iframe,embed,object,video",Te=o=>o.width>innerWidth/2&&o.height>innerHeight/2;function Me(o,t,n=[]){for(let e of o.querySelectorAll("*")){if(e.shadowRoot&&Me(e.shadowRoot,t,n),!e.matches(Be))continue;let i=e.matches(Ve);if(i&&getComputedStyle(e).pointerEvents==="none")continue;let a=[...e.getClientRects()].filter(g=>g.width>0&&g.height>0&&g.bottom>0&&g.top<innerHeight&&(g.left<t||g.right>document.documentElement.clientWidth-t)&&(i||!Te(g)));a.length&&e.checkVisibility({checkVisibilityCSS:!0})&&n.push(...a)}return n}function Ae(o,t,n){let e=document.createElement("button"),i=document.createElement("img");i.alt="";let a=document.createElement("span"),g=document.createElement("b");e.append(i,a,g),e.className="marker",e.type="button",e.title="Drag or use the arrow keys to move";let h={right:!0,top:.5},d,m,p=!1,y=()=>Math.max(1,innerHeight-e.offsetHeight-2*O),C=r=>r?document.documentElement.clientWidth-e.offsetWidth-O:O;function v(){let r=e.offsetWidth,c=e.offsetHeight,u=Me(document,O+r+ie),k=(L,E)=>{let _=C(L);return u.some(T=>T.left<_+r+ie&&T.right>_-ie&&T.top<E+c+ie&&T.bottom>E-ie)?!1:[[_+r/2,E+c/2],[_,E],[_+r,E],[_,E+c],[_+r,E+c]].every(([T=0,J=0])=>{let I=document.elementsFromPoint(T,J).find(te=>te!==o);return!I||getComputedStyle(I).cursor!=="pointer"||Te(I.getBoundingClientRect())})};return(L,E,_=[1,-1])=>{for(let T=0;T<=innerHeight;T+=je)for(let J of _){let I=E+J*T;if(I>=O&&I<=O+y()&&k(L,I))return{right:L,y:I}}}}function l(r){d=r,e.style.visibility=r?"visible":"hidden",r&&(e.style.left=r.right?"auto":O+"px",e.style.right=r.right?O+"px":"auto",e.style.top=r.y+"px")}function w(r=!0){if(e.parentNode&&n.mount(),!e.isConnected||m&&p)return;let c=v(),u=r&&d&&c(d.right,d.y,[0]),k=O+h.top*y();l(u||c(h.right,k)||c(!h.right,k))}function S(r){h={right:r.right,top:(r.y-O)/y()},n.move(h)}let P,W=r=>()=>{P??=window.setTimeout(()=>{P=void 0,document.visibilityState==="visible"&&w()},r)},H=W(150),x=new MutationObserver(W(1e3)),q;function F(){x.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),q=window.setInterval(H,2500),window.addEventListener("scroll",H,{capture:!0,passive:!0}),window.addEventListener("resize",H)}function Y(){x.disconnect(),window.removeEventListener("scroll",H,{capture:!0}),window.removeEventListener("resize",H),window.clearInterval(q),window.clearTimeout(P),P=void 0,m=void 0,d=void 0,e.remove()}return e.onpointerdown=r=>{r.button===0&&(p=!1,m={x:r.clientX,y:r.clientY},e.setPointerCapture(r.pointerId))},e.onpointermove=r=>{m&&(Math.hypot(r.clientX-m.x,r.clientY-m.y)>4&&(p=!0),p&&(e.style.right="auto",e.style.left=r.clientX-e.offsetWidth/2+"px",e.style.top=r.clientY-e.offsetHeight/2+"px"))},e.onpointerup=r=>{if(m=void 0,!p)return;let c=r.clientY-e.offsetHeight/2;S({right:r.clientX>innerWidth/2,y:Math.min(O+y(),Math.max(O,c))}),w(!1)},e.onpointercancel=()=>{m=void 0,p=!1,w(!1)},e.onclick=()=>{p?p=!1:n.open()},e.onkeydown=r=>{if(p=!1,!d||!r.key.startsWith("Arrow")||r.altKey||r.ctrlKey||r.metaKey||r.shiftKey)return;let c=v(),u;r.key==="ArrowUp"?u=c(d.right,d.y-24,[-1]):r.key==="ArrowDown"?u=c(d.right,d.y+24,[1]):r.key==="ArrowLeft"?u=c(!1,d.y):u=c(!0,d.y),r.preventDefault(),u&&(l(u),S(u))},{remove:Y,focus:()=>e.focus({preventScroll:!0}),show({comments:r,unread:c},u){let k=!u||u.right===h.right&&u.top===h.top;u&&(h=u),a.textContent=String(r),g.textContent=c>99?"99+":String(c),g.hidden=!c,e.setAttribute("aria-label",le(r,"comment")+(c?`, ${c} unread`:"")+". Open discussions on this page"),e.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),t.prepend(e),F()),w(k)}}}function Pe(o){let t=[];for(let n=o;n&&n!==document;n=n.parentNode){let e=1;for(let a=n.previousSibling;a;a=a.previousSibling)a.nodeName===n.nodeName&&e++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();t.unshift(i+"["+e+"]")}return"/"+t.join("/")}function _e(o){return{startContainer:Pe(o.startContainer),startOffset:o.startOffset,endContainer:Pe(o.endContainer),endOffset:o.endOffset}}function He(o){let t=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(t)?document.evaluate(t,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Ge(o,t){try{let n=JSON.parse(o),e=He(n.startContainer),i=He(n.endContainer);if(!e||!i)return;let a=document.createRange();if(a.setStart(e,n.startOffset),a.setEnd(i,n.endOffset),!a.collapsed&&(!t||a.toString().trim()===t))return a}catch{}}function Je(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),t=[],n="";for(;o.nextNode();){let e=o.currentNode;if(e.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){n+="\0";continue}e.nodeValue&&(t.push({node:e,offset:n.length}),n+=e.nodeValue)}return{text:n,nodes:t}}function Ie(){let o;return({rangeSelector:t,quote:n,rangeStart:e,rangeEnd:i})=>{if(t){let l=Ge(t,n);if(l)return l}if(!n||!document.body)return;o??=Je();let{text:a,nodes:g}=o,h=a.indexOf(n);if(h<0||a.lastIndexOf(n)!==h)return;let d=!t&&e!=null&&i!=null&&e>=0&&e<i&&i<=n.length,m=h+(d?e:0),p=h+(d?i:n.length),y=g.findLast(l=>l.offset<=m),C=g.findLast(l=>l.offset<p);if(!y||!C)return;let v=document.createRange();return v.setStart(y.node,m-y.offset),v.setEnd(C.node,p-C.offset),v}}var Ne=`:host {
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
`;var B=document.createElement("div"),V=B.attachShadow({mode:"closed"}),ze=new CSSStyleSheet;ze.replaceSync(Ne);V.adoptedStyleSheets=[ze];B.style.setProperty("all","initial","important");B.style.setProperty("display","contents","important");var j=new Map,K=()=>Re(location.href),Q=K(),re,se,ue=!1,Z,R,Ke,ae,z,Oe=!1;function s(o,t,n,e){let i=document.createElement(o);return e&&(i.className=e),n&&(i.textContent=n),t.appendChild(i),i}function ee(){if(B.isConnected||document.documentElement.appendChild(B),!Oe){Oe=!0;for(let[o,t]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+t+".woff2"),e=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(e),e.load().catch(()=>{})}}}function fe(o,t,n,e){let i=s("a",o,t,e);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function G(o,t){ee(),V.querySelector(".toast")?.remove();let n=s("div",V,o,"toast");n.setAttribute("role","status"),t&&fe(n,`View in ${A} \u2197`,t),setTimeout(()=>n.remove(),5e3)}function ve(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...j.keys()))}var de=Ae(B,V,{mount:ee,open:()=>void et(),move:o=>void N({type:"marker",url:location.href,place:o})});function D(){window.clearInterval(Ke),ae=void 0,re=void 0,se=void 0,ue=!1,R?.remove(),R=void 0,Z?.remove(),Z=void 0,z?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function We(){let o=ue;D(),o&&de.focus()}function we(o){D(),ee();let t=s("aside",V,"","panel");R=t,t.setAttribute("role","dialog"),t.setAttribute("aria-label",o);let n=s("header",t),e=s("div",n,"","brand"),i=s("img",e);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),e.append(A);let a=s("button",n,"\xD7","close");return a.setAttribute("aria-label","Close"),a.onclick=We,t}function xe(o,t,n,e){let i=s("label",o),a=s("input",i);return a.name="destination",a.type="radio",a.checked=n,a.onchange=()=>{a.checked&&e()},s("span",i,t),a}async function Ze(o){let t=o,n=Q,e=we(`Save a highlight to ${A}`),i=s("form",e);s("h2",i,"Highlight");let a=s("blockquote",i);s("p",i,"Select a different phrase on the page to change the highlight.");let g=s("label",i,"Add a note"),h=s("textarea",g);h.maxLength=1e4,h.rows=2,h.placeholder="What stood out?";let d=s("fieldset",i);s("legend",d,"Save to"),d.hidden=!0;let m=s("label",i,"Collection"),p=s("select",m);m.hidden=!0;let y=s("p",i);y.setAttribute("role","alert"),y.hidden=!0;let C=s("footer",i),v=s("small",C,"Checking your library\u2026"),l=s("button",C,"Save highlight");l.disabled=!0;let w=!1,S,P=r=>{y.hidden=!1,y.textContent=r};ae=r=>{if(w)return;t=r,a.textContent=r.toString().trim();let c=r.getBoundingClientRect();e.classList.toggle("left",c.left+c.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(r))},ae(t),window.getSelection()?.removeAllRanges(),h.focus({preventScroll:!0});function W(){v.textContent="Sign in, then reopen the highlight.",l.hidden=!0,fe(C,"Sign in \u2197",ce,"action")}let H=await N({type:"prepare",url:location.href});if(R!==e)return;if(H.login)return W();if(H.error){v.textContent="",P(H.error);return}let{personal:x,discussions:q,choices:F}=H.data;(x||q.length)&&$(),x||Le(p,F,v);let Y=r=>{S=r,m.hidden=!!S,S?v.textContent=S.audience:p.dispatchEvent(new Event("change"))};if(q.length){d.hidden=!1,xe(d,"My library",!0,()=>Y(x));for(let r of q){let c=xe(d,"Shared by "+(r.owner??"a reader")+(r.canComment?"":" \xB7 View only"),!1,()=>Y(r));c.disabled=!r.canComment}}Y(x),l.disabled=!1,i.onsubmit=async r=>{if(r.preventDefault(),w)return;if(K()!==n||t.toString().trim()!==a.textContent){P("This page changed. Select the passage again.");return}w=h.disabled=p.disabled=d.disabled=l.disabled=!0,y.hidden=!0,l.textContent="Saving\u2026";let c=h.value.trim(),u=_e(t),k=await N({type:"highlight",url:location.href,title:document.title,quote:a.textContent,text:c,range:u,collectionId:!S&&p.value?p.value:null,linkId:S?.id,shared:S?.shared??!!F.find(L=>L.id===p.value)?.shared});if(w=h.disabled=p.disabled=d.disabled=l.disabled=!1,l.textContent="Save highlight",k.login)return W();if(k.error)return P(k.error);R===e&&D(),K()===n&&(j.set(t,{text:c,quote:a.textContent,id:k.data.focus,linkId:k.data.id,author:k.data.author,owner:S&&S!==x?S.owner??"a reader":null}),ve(),G("Highlight saved",oe(k.data)),$())}}async function et(){let o=Q,t=we("Discussions on this page");ue=!0,re=[];let n=s("div",t,"","discussions"),e=s("h2",n,"Discussions on this page");e.tabIndex=-1,e.focus({preventScroll:!0});let i=s("p",n,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let a=s("div",n),g=s("footer",n,"","hide-marker");for(let[m,p]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])s("button",g,m,"quiet").onclick=async()=>{let y=await N({type:"marker",url:location.href,hide:p});if(y.error)return G(y.error);de.remove(),R===t&&D(),G("Marker hidden. Use the toolbar button to show it again.")};let h,d=0;se=async()=>{let m=++d,p=await N({type:"discussions",url:location.href});if(R!==t||o!==K()||m!==d)return;if(p.login||p.error){h===void 0&&(i.textContent=p.error??`Sign in to ${A} to view discussions.`);return}let y=JSON.stringify(p.data);if(y===h)return;h=y;let C=p.data;i.hidden=C.length>0,i.textContent="No discussions yet. Select a passage on the page to start one.";let v=a.contains(V.activeElement);a.replaceChildren();for(let l of C){let w=s("button",a,"","thread-item"),S=l.author.name??"Reader";l.note?s("span",w,l.text||"Page note"):s("q",w,l.quote??"Saved selection"),s("small",w,[l.note?"Page note by "+S:S,l.owner&&"Shared by "+l.owner,le(l.comments,"comment")].filter(Boolean).join(" \xB7 ")),l.unread&&s("b",w,l.unread+" unread"),w.onclick=()=>{ke([l]),ue=!0}}v&&e.focus({preventScroll:!0})},await se()}async function ke(o,t=0,n=new Map){let e=o[t];if(!e)return;let i=Q,a=e.note?"page note":"highlight",g=e.note?"Page note":"Highlight discussion",h=we(g);re=o.map(f=>f.linkId);let d=s("form",h),m={linkId:e.linkId,focus:e.id},p=new Set;if(s("h2",d,g),o.length>1){let f=s("fieldset",d);s("legend",f,"Overlapping highlights ("+o.length+")"),o.forEach((b,M)=>xe(f,(b.owner?"Shared by "+b.owner:"My library")+" \xB7 "+(b.text||b.quote||"Highlight").slice(0,60),M===t,()=>void ke(o,M,n)))}e.note||s("blockquote",d,e.quote??"Saved selection");let y=fe(d,`Open discussion in ${A} \u2197`,oe({id:e.linkId,focus:e.id})),C=d.querySelector("input:checked");C?C.focus():y.focus({preventScroll:!0});let v=s("p",d,"Loading discussion\u2026","thread-status");v.setAttribute("role","status");let l=s("div",d,"","thread");l.setAttribute("role","log");let w=s("div",d,"","reply-target");w.hidden=!0;let S=s("span",w),P=s("button",w,"\xD7","close");P.type="button",P.setAttribute("aria-label","Reply to the "+a+" instead");let W=s("label",d),H=s("span",W,"Reply to this "+a),x=s("textarea",W);x.maxLength=1e4,x.rows=2,x.placeholder="Write a reply\u2026",x.value=n.get(e.id)?.text??"";let q=s("label",d,"","review"),F=s("input",q);F.type="checkbox",q.append(" This article is now shared. Allow invited readers to see this draft.");let Y=s("footer",d),r=s("small",Y),c=s("button",Y,"Send reply");c.disabled=W.hidden=Y.hidden=q.hidden=!0;let u,k=n.get(e.id)?.parentId,L=!1,E=()=>{if(!u)return;let f=u.shared&&n.get(e.id)?.startedPrivate;f||(F.checked=!1),q.hidden=!f||!u.canComment,W.hidden=Y.hidden=!u.canComment&&!x.value,c.disabled=L||!u.canComment||!x.value.trim()||!!f&&!F.checked,r.textContent=u.canComment?u.audience:"You have view-only access."};F.onchange=E;let _=()=>{u&&(x.value?n.set(e.id,{text:x.value,parentId:k,startedPrivate:!u.shared||!!n.get(e.id)?.startedPrivate}):n.delete(e.id),E())};x.oninput=_;function T(){let f=u?.comments.find(b=>b.id===k);w.hidden=!f,H.textContent=f?"Your reply":"Reply to this "+a,S.textContent=f?"Replying to "+(f.name??"Reader")+" \xB7 "+f.text:""}function J(f){L||(k=f,T(),_(),x.focus())}P.onclick=()=>J(),x.onkeydown=f=>{f.key==="Enter"&&(f.metaKey||f.ctrlKey)&&(f.preventDefault(),d.requestSubmit())};let I=!1;async function te(){if(I||L||i!==K())return;I=!0;let f=await N({type:"thread",url:location.href,...m});if(I=!1,R!==h||i!==K()||L)return;if(f.login||f.changed){D(),G(f.error??`Sign in to ${A} to view this discussion.`,ce),$();return}if(f.error){v.hidden=!1,v.textContent=f.error;return}let b=f.data;l.classList.toggle("can-reply",b.canComment&&b.shared);let M=u?.comments??[],U=M.every((ne,he)=>ne.id===b.comments[he]?.id);if(!U||M.length!==b.comments.length){let ne=!u||l.scrollHeight-l.clientHeight-l.scrollTop<12;U||l.replaceChildren();let he=new Map(b.comments.map(X=>[X.id,X]));for(let X of b.comments.slice(U?M.length:0)){let ge=s("div",l,"","byline"),Se=X.name??"Reader",$e=fe(ge,Se+" \u2197",oe({id:m.linkId,focus:X.id}));$e.title=`Open this comment in ${A}`;let Ce=X.parentId&&X.parentId!==m.focus&&he.get(X.parentId);Ce&&s("span",ge,"to "+(Ce.name??"Reader"));let me=s("button",ge,"Reply");me.type="button",me.setAttribute("aria-label","Reply to "+Se),me.onclick=()=>J(X.id),s("p",l,X.text)}ne&&(l.scrollTop=l.scrollHeight)}u=b,T(),v.hidden=b.canComment||!!x.value,v.textContent="You have view-only access.",E(),Xe(b)}async function Xe(f){if(document.visibilityState!=="visible")return;let b=f.unread.filter(U=>!p.has(U));for(let U of[m.focus,...f.comments.map(ne=>ne.id)])p.add(U);if(!b.length)return;if((await N({type:"read",url:location.href,commentIds:b})).data)$();else for(let U of b)p.delete(U)}Ke=window.setInterval(()=>{document.visibilityState==="visible"&&te()},15e3),await te(),d.onsubmit=async f=>{if(f.preventDefault(),c.disabled||!u||i!==K())return;L=c.disabled=x.disabled=!0;let b=d.querySelector("fieldset");b&&(b.disabled=!0),c.textContent="Sending\u2026";let M=await N({type:"reply",text:x.value.trim(),parentId:k,shared:u.shared,url:location.href,...m});if(!(R!==h||i!==K())){if(M.login||M.error){v.hidden=!1,v.textContent=M.error??`Sign in to ${A} to reply.`,L=x.disabled=!1,b&&(b.disabled=!1),c.textContent="Send reply",E(),M.changed&&te();return}D(),G("Reply sent",oe(M.data)),$()}}}function De(o,t){return Array.from(o.getClientRects()).some(n=>t.clientX>=n.left&&t.clientX<=n.right&&t.clientY>=n.top&&t.clientY<=n.bottom)}function Ye(o,t,n){let e=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(t,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,e)+"px"}function qe(o){if(!o.isTrusted||o.target===B)return;Z?.remove();let t=window.getSelection();if(!t?.rangeCount||t.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=t.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){G("Choose a passage shorter than 20,000 characters.");return}if(ae)return ae(n);let e=n.getBoundingClientRect();ee();let i=s("button",V,"Highlight","tool");Z=i;let a=o instanceof MouseEvent?o.clientX:e.left;Ye(i,a-i.offsetWidth/2,e.top>54?e.top-48:e.bottom+8),i.onmousedown=g=>g.preventDefault(),i.onclick=()=>void Ze(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var ye=0;function pe(){ye++,j.clear(),ve(),z?.remove(),de.remove()}async function $(){let o=++ye,t=Q,n=await N({type:"restore",url:location.href});if(K()!==t||o!==ye||n.error)return;let e=n.data;if(!e){pe(),re&&D();return}j.clear(),z?.remove();let i=Ie();for(let a of e.marks){let g=i(a);g&&j.set(g,{...a,quote:g.toString().trim()})}ve(),e.settings.everywhere||e.settings.site?de.remove():(ee(),de.show(e,e.settings.place)),se?se():re?.some(a=>!e.links.includes(a))&&D()}function be(){K()!==Q&&(Q=K(),D(),pe(),$())}if(location.origin==="http://localhost:3000"){let o=()=>void N({type:"sync",url:location.href});o(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&o()});let t=n=>{if(!n.isTrusted||n.button>1||!(n.target instanceof Element))return;let e=n.target.closest("a[data-knotion-original]");e&&N({type:"original",url:e.href})};document.addEventListener("click",t,!0),document.addEventListener("auxclick",t,!0)}else{chrome.runtime.onMessage.addListener((t,n)=>{n.id!==chrome.runtime.id||t.type!=="synced"||(t.switched&&(R&&G(`Your ${A} account changed.`),D(),pe()),be(),$())}),window.addEventListener("pagehide",()=>{D(),pe()}),window.addEventListener("pageshow",t=>{t.persisted&&$()}),window.addEventListener("focus",()=>{R||$()}),document.addEventListener("mouseup",t=>{be(),qe(t)}),document.addEventListener("keyup",t=>{t.key==="Escape"&&D(),t.key==="Shift"&&!R&&qe(t)});for(let t of["keydown","keyup","keypress","beforeinput","input"])V.addEventListener(t,n=>{t==="keydown"&&n.key==="Escape"&&We(),n.stopPropagation()});document.addEventListener("mousedown",t=>{t.target!==B&&Z?.remove()}),window.addEventListener("scroll",()=>{Z?.remove(),z?.remove()},!0);let o;document.addEventListener("click",t=>{if(!t.isTrusted||!j.size||R||t.target===B||!window.getSelection()?.isCollapsed||t.defaultPrevented||t.target instanceof Element&&t.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let n=[...j].filter(([e])=>De(e,t)).map(([,e])=>e);n.length&&ke(n)}),document.addEventListener("mousemove",t=>{if(!(!j.size||R)){for(let[n,e]of j)if(De(n,t)){if(o===n&&z?.isConnected)return;o=n,z?.remove(),ee(),z=s("div",V,void 0,"tooltip");let i=(e.author.name??"Reader")+" \xB7 Click to discuss";s("strong",z,i),e.text&&s("p",z,e.text),Ye(z,t.clientX+10,t.clientY+18);return}z?.remove()}}),window.navigation.addEventListener("currententrychange",be),$()}})();
