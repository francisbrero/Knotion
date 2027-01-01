"use strict";(()=>{var T="HighlightClub";var Fe=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function Be(o){let e=(o.split("=")[0]??"").toLowerCase();return e.startsWith("utm_")||Fe.has(e)}var Re=o=>o.split("&").filter(e=>e&&!Be(e)).join("&");function Le(o){let e=new URL(o);e.search=Re(e.search.slice(1));let[n="",...t]=e.hash.split("?"),i=Re(t.join("?")),a=/^#!|\//.test(n)||i;return e.hash=a?n+(i&&"?"+i):"",e.href}async function H(o){try{let e=await chrome.runtime.sendMessage(o);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:`This link changed. Reopen ${T} to check who can see it.`};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:`Couldn\u2019t reach ${T}. Check your connection and try again.`}}var de=(o,e)=>o+" "+e+(o===1?"":"s"),le="http://localhost:3000/dashboard";function ne({id:o,focus:e}){return le+"/"+encodeURIComponent(o)+(e?"?focus="+encodeURIComponent(e):"")}function Me(o,e,n){o.replaceChildren(new Option("No collection",""));for(let t of e){let i=t.name+(t.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,t.id))}o.onchange=()=>{let t=e.find(i=>i.id===o.value);n.textContent=t?.shared?"Shared with "+t.name:"Only you"},o.onchange()}var P=8,oe=4,Ve=8,Ge=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(o=>"[role="+o+"]")].join(),Je="iframe,embed,object,video",Ae=o=>o.width>innerWidth/2&&o.height>innerHeight/2;function Te(o){let e=o.getRootNode();return o.parentElement??(e instanceof ShadowRoot?e.host:null)}function Qe(o){if(getComputedStyle(o).cursor!=="pointer")return!1;let e=o;for(let n=Te(o);n&&getComputedStyle(n).cursor==="pointer";n=Te(n))e=n;return!e.contains(document.body)&&!Ae(e.getBoundingClientRect())}function He(o,e,n,t=[]){for(let i of o.querySelectorAll("*")){if(i===n)continue;let a=i instanceof HTMLElement&&chrome.dom.openOrClosedShadowRoot(i);a&&He(a,e,n,t);let w=i.matches(Je),c=[...i.getClientRects()].filter(d=>d.width>0&&d.height>0&&d.bottom>0&&d.top<innerHeight&&(d.left<e||d.right>document.documentElement.clientWidth-e)&&(w||!Ae(d)));!c.length||getComputedStyle(i).pointerEvents==="none"||!i.matches(Ge)&&!Qe(i)||i.checkVisibility({checkVisibilityCSS:!0})&&t.push(...c)}return t}function Pe(o,e,n){let t=document.createElement("button"),i=document.createElement("img");i.alt="";let a=document.createElement("span"),w=document.createElement("b");t.append(i,a,w),t.className="marker",t.type="button",t.title="Drag or use the arrow keys to move";let c={right:!0,top:.5},d,m,g=!1,b=()=>Math.max(1,innerHeight-t.offsetHeight-2*P),C=r=>r?document.documentElement.clientWidth-t.offsetWidth-P:P;function v(){let r=t.offsetWidth,u=t.offsetHeight,l=He(document,P+r+oe,o),S=(L,X)=>{let J=C(L);return!l.some(N=>N.left<J+r+oe&&N.right>J-oe&&N.top<X+u+oe&&N.bottom>X-oe)};return(L,X,J=[1,-1])=>{for(let N=0;N<=innerHeight;N+=Ve)for(let ae of J){let B=X+ae*N;if(B>=P&&B<=P+b()&&S(L,B))return{right:L,y:B}}}}function p(r){d=r,t.style.visibility=r?"visible":"hidden",r&&(t.style.left=r.right?"auto":P+"px",t.style.right=r.right?P+"px":"auto",t.style.top=r.y+"px")}function h(r=!0){if(t.parentNode&&n.mount(),!t.isConnected||m&&g)return;let u=v(),l=r&&d&&u(d.right,d.y,[0]),S=P+c.top*b();p(l||u(c.right,S)||u(!c.right,S))}function k(r){c={right:r.right,top:(r.y-P)/b()},n.move(c)}let E,q=r=>()=>{E??=window.setTimeout(()=>{E=void 0,document.visibilityState==="visible"&&h()},r)},A=q(150),y=new MutationObserver(q(1e3)),I;function Y(){y.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),I=window.setInterval(A,2500),window.addEventListener("scroll",A,{capture:!0,passive:!0}),window.addEventListener("resize",A)}function z(){y.disconnect(),window.removeEventListener("scroll",A,{capture:!0}),window.removeEventListener("resize",A),window.clearInterval(I),window.clearTimeout(E),E=void 0,m=void 0,d=void 0,t.remove()}return t.onpointerdown=r=>{r.button===0&&(g=!1,m={x:r.clientX,y:r.clientY},t.setPointerCapture(r.pointerId))},t.onpointermove=r=>{m&&(Math.hypot(r.clientX-m.x,r.clientY-m.y)>4&&(g=!0),g&&(t.style.right="auto",t.style.left=r.clientX-t.offsetWidth/2+"px",t.style.top=r.clientY-t.offsetHeight/2+"px"))},t.onpointerup=r=>{if(m=void 0,!g)return;let u=r.clientY-t.offsetHeight/2;k({right:r.clientX>innerWidth/2,y:Math.min(P+b(),Math.max(P,u))}),h(!1)},t.onpointercancel=()=>{m=void 0,g=!1,h(!1)},t.onclick=()=>{g?g=!1:n.open()},t.onkeydown=r=>{if(g=!1,!d||!r.key.startsWith("Arrow")||r.altKey||r.ctrlKey||r.metaKey||r.shiftKey)return;let u=v(),l;r.key==="ArrowUp"?l=u(d.right,d.y-24,[-1]):r.key==="ArrowDown"?l=u(d.right,d.y+24,[1]):r.key==="ArrowLeft"?l=u(!1,d.y):l=u(!0,d.y),r.preventDefault(),l&&(p(l),k(l))},{remove:z,focus:()=>t.focus({preventScroll:!0}),show({comments:r,unread:u},l){let S=!l||l.right===c.right&&l.top===c.top;l&&(c=l),a.textContent=String(r),w.textContent=u>99?"99+":String(u),w.hidden=!u,t.setAttribute("aria-label",de(r,"comment")+(u?`, ${u} unread`:"")+". Open discussions on this page"),t.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),e.prepend(t),Y()),h(S)}}}function _e(o){let e=[];for(let n=o;n&&n!==document;n=n.parentNode){let t=1;for(let a=n.previousSibling;a;a=a.previousSibling)a.nodeName===n.nodeName&&t++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();e.unshift(i+"["+t+"]")}return"/"+e.join("/")}function Ne(o){return{startContainer:_e(o.startContainer),startOffset:o.startOffset,endContainer:_e(o.endContainer),endOffset:o.endOffset}}function Ie(o){let e=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Ze(o,e){try{let n=JSON.parse(o),t=Ie(n.startContainer),i=Ie(n.endContainer);if(!t||!i)return;let a=document.createRange();if(a.setStart(t,n.startOffset),a.setEnd(i,n.endOffset),!a.collapsed&&(!e||a.toString().trim()===e))return a}catch{}}function et(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],n="";for(;o.nextNode();){let t=o.currentNode;if(t.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){n+="\0";continue}t.nodeValue&&(e.push({node:t,offset:n.length}),n+=t.nodeValue)}return{text:n,nodes:e}}function Oe(){let o;return({rangeSelector:e,quote:n,rangeStart:t,rangeEnd:i})=>{if(e){let p=Ze(e,n);if(p)return p}if(!n||!document.body)return;o??=et();let{text:a,nodes:w}=o,c=a.indexOf(n);if(c<0||a.lastIndexOf(n)!==c)return;let d=!e&&t!=null&&i!=null&&t>=0&&t<i&&i<=n.length,m=c+(d?t:0),g=c+(d?i:n.length),b=w.findLast(p=>p.offset<=m),C=w.findLast(p=>p.offset<g);if(!b||!C)return;let v=document.createRange();return v.setStart(b.node,m-b.offset),v.setEnd(C.node,g-C.offset),v}}var De=`:host {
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
`;var j=document.createElement("div"),F=j.attachShadow({mode:"closed"}),We=new CSSStyleSheet;We.replaceSync(De);F.adoptedStyleSheets=[We];j.style.setProperty("all","initial","important");j.style.setProperty("display","contents","important");var U=new Map,D=()=>Le(location.href),Q=D(),V,ie,ce=!1,ve,Z,R,Ye,re,O,qe=!1;function s(o,e,n,t){let i=document.createElement(o);return t&&(i.className=t),n&&(i.textContent=n),e.appendChild(i),i}function ee(){if(j.isConnected||document.documentElement.appendChild(j),!qe){qe=!0;for(let[o,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+e+".woff2"),t=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(t),t.load().catch(()=>{})}}}function ue(o,e,n,t){let i=s("a",o,e,t);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function G(o,e){ee(),F.querySelector(".toast")?.remove();let n=s("div",F,o,"toast");n.setAttribute("role","status"),e&&ue(n,`View in ${T} \u2197`,e),setTimeout(()=>n.remove(),5e3)}function we(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...U.keys()))}var se=Pe(j,F,{mount:ee,open:()=>{let o=R?.querySelectorAll("textarea")??[];ve?.size||[...o].some(e=>e.value.trim())?G("Send your draft or close it first."):ot()},move:o=>void H({type:"marker",url:location.href,place:o})});function _(){window.clearInterval(Ye),re=void 0,V=void 0,ie=void 0,ve=void 0,ce=!1,R?.remove(),R=void 0,Z?.remove(),Z=void 0,O?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function Xe(){let o=ce;_(),o&&se.focus()}function ke(o){_(),ee();let e=s("aside",F,"","panel");R=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",o);let n=s("header",e),t=s("div",n,"","brand"),i=s("img",t);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),t.append(T);let a=s("button",n,"\xD7","close");return a.setAttribute("aria-label","Close"),a.onclick=Xe,e}function xe(o,e,n,t){let i=s("label",o),a=s("input",i);return a.name="destination",a.type="radio",a.checked=n,a.onchange=()=>{a.checked&&t()},s("span",i,e),a}async function nt(o){let e=o,n=Q,t=ke(`Save a highlight to ${T}`),i=s("form",t);s("h2",i,"Highlight");let a=s("blockquote",i);s("p",i,"Select a different phrase on the page to change the highlight.");let w=s("label",i,"Add a note"),c=s("textarea",w);c.maxLength=1e4,c.rows=2,c.placeholder="What stood out?";let d=s("fieldset",i);s("legend",d,"Save to"),d.hidden=!0;let m=s("label",i,"Collection"),g=s("select",m);m.hidden=!0;let b=s("p",i);b.setAttribute("role","alert"),b.hidden=!0;let C=s("footer",i),v=s("small",C,"Checking your library\u2026"),p=s("button",C,"Save highlight");p.disabled=!0;let h=!1,k,E=r=>{b.hidden=!1,b.textContent=r};re=r=>{if(h)return;e=r,a.textContent=r.toString().trim();let u=r.getBoundingClientRect();t.classList.toggle("left",u.left+u.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(r))},re(e),window.getSelection()?.removeAllRanges(),c.focus({preventScroll:!0});function q(){v.textContent="Sign in, then reopen the highlight.",p.hidden=!0,ue(C,"Sign in \u2197",le,"action")}let A=await H({type:"prepare",url:location.href});if(R!==t)return;if(A.login)return q();if(A.error){v.textContent="",E(A.error);return}let{personal:y,discussions:I,choices:Y}=A.data;(y||I.length)&&W(),y||Me(g,Y,v);let z=r=>{k=r,m.hidden=!!k,k?v.textContent=k.audience:g.dispatchEvent(new Event("change"))};if(I.length){d.hidden=!1,xe(d,"My library",!0,()=>z(y));for(let r of I){let u=xe(d,"Shared by "+(r.owner??"a reader")+(r.canComment?"":" \xB7 View only"),!1,()=>z(r));u.disabled=!r.canComment}}z(y),p.disabled=!1,i.onsubmit=async r=>{if(r.preventDefault(),h)return;if(D()!==n||e.toString().trim()!==a.textContent){E("This page changed. Select the passage again.");return}h=c.disabled=g.disabled=d.disabled=p.disabled=!0,b.hidden=!0,p.textContent="Saving\u2026";let u=c.value.trim(),l=Ne(e),S=await H({type:"highlight",url:location.href,title:document.title,quote:a.textContent,text:u,range:l,collectionId:!k&&g.value?g.value:null,linkId:k?.id,shared:k?.shared??!!Y.find(L=>L.id===g.value)?.shared});if(h=c.disabled=g.disabled=d.disabled=p.disabled=!1,p.textContent="Save highlight",S.login)return q();if(S.error)return E(S.error);R===t&&_(),D()===n&&(U.set(e,{text:u,quote:a.textContent,id:S.data.focus,linkId:S.data.id,author:S.data.author,owner:k&&k!==y?k.owner??"a reader":null}),we(),G("Highlight saved",ne(S.data)),W())}}async function ot(){let o=Q,e=ke("Discussions on this page");ce=!0,V=[];let n=s("div",e,"","discussions"),t=s("h2",n,"Discussions on this page");t.tabIndex=-1,t.focus({preventScroll:!0});let i=s("p",n,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let a=s("div",n),w=s("footer",n,"","hide-marker");for(let[m,g]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])s("button",w,m,"quiet").onclick=async()=>{let b=await H({type:"marker",url:location.href,hide:g});if(b.error)return G(b.error);se.remove(),R===e&&_(),G("Marker hidden. Use the toolbar button to show it again.")};let c,d=0;ie=async m=>{let g=++d;V?.some(h=>!m.includes(h))&&(V=[],c=void 0,a.replaceChildren(),i.hidden=!1,i.textContent="Loading discussions\u2026");let b=await H({type:"discussions",url:location.href});if(R!==e||o!==D()||g!==d)return;if(b.login||b.error){c===void 0&&(i.textContent=b.error??`Sign in to ${T} to view discussions.`);return}let C=JSON.stringify(b.data);if(C===c)return;c=C;let v=b.data;V=v.map(h=>h.linkId),i.hidden=v.length>0,i.textContent="No discussions yet. Select a passage on the page to start one.";let p=a.contains(F.activeElement);a.replaceChildren();for(let h of v){let k=s("button",a,"","thread-item"),E=h.author.name??"Reader";h.note?s("span",k,h.text||"Page note"):s("q",k,h.quote??"Saved selection"),s("small",k,[h.note?"Page note by "+E:E,h.owner&&"Shared by "+h.owner,de(h.comments,"comment")].filter(Boolean).join(" \xB7 ")),h.unread&&s("b",k,h.unread+" unread"),k.onclick=()=>{Se([h]),ce=!0}}p&&t.focus({preventScroll:!0})},await ie([])}async function Se(o,e=0,n=new Map){let t=o[e];if(!t)return;let i=Q,a=t.note?"page note":"highlight",w=t.note?"Page note":"Highlight discussion",c=ke(w);V=o.map(f=>f.linkId),ve=n;let d=s("form",c),m={linkId:t.linkId,focus:t.id},g=new Set;if(s("h2",d,w),o.length>1){let f=s("fieldset",d);s("legend",f,"Overlapping highlights ("+o.length+")"),o.forEach((x,M)=>xe(f,(x.owner?"Shared by "+x.owner:"My library")+" \xB7 "+(x.text||x.quote||"Highlight").slice(0,60),M===e,()=>void Se(o,M,n)))}t.note||s("blockquote",d,t.quote??"Saved selection");let b=ue(d,`Open discussion in ${T} \u2197`,ne({id:t.linkId,focus:t.id})),C=d.querySelector("input:checked");C?C.focus():b.focus({preventScroll:!0});let v=s("p",d,"Loading discussion\u2026","thread-status");v.setAttribute("role","status");let p=s("div",d,"","thread");p.setAttribute("role","log");let h=s("div",d,"","reply-target");h.hidden=!0;let k=s("span",h),E=s("button",h,"\xD7","close");E.type="button",E.setAttribute("aria-label","Reply to the "+a+" instead");let q=s("label",d),A=s("span",q,"Reply to this "+a),y=s("textarea",q);y.maxLength=1e4,y.rows=2,y.placeholder="Write a reply\u2026",y.value=n.get(t.id)?.text??"";let I=s("label",d,"","review"),Y=s("input",I);Y.type="checkbox",I.append(" This article is now shared. Allow invited readers to see this draft.");let z=s("footer",d),r=s("small",z),u=s("button",z,"Send reply");u.disabled=q.hidden=z.hidden=I.hidden=!0;let l,S=n.get(t.id)?.parentId,L=!1,X=()=>{if(!l)return;let f=l.shared&&n.get(t.id)?.startedPrivate;f||(Y.checked=!1),I.hidden=!f||!l.canComment,q.hidden=z.hidden=!l.canComment&&!y.value,u.disabled=L||!l.canComment||!y.value.trim()||!!f&&!Y.checked,r.textContent=l.canComment?l.audience:"You have view-only access."};Y.onchange=X;let J=()=>{l&&(y.value?n.set(t.id,{text:y.value,parentId:S,startedPrivate:!l.shared||!!n.get(t.id)?.startedPrivate}):n.delete(t.id),X())};y.oninput=J;function N(){let f=l?.comments.find(x=>x.id===S);h.hidden=!f,A.textContent=f?"Your reply":"Reply to this "+a,k.textContent=f?"Replying to "+(f.name??"Reader")+" \xB7 "+f.text:""}function ae(f){L||(S=f,N(),J(),y.focus())}E.onclick=()=>ae(),y.onkeydown=f=>{f.key==="Enter"&&(f.metaKey||f.ctrlKey)&&(f.preventDefault(),d.requestSubmit())};let B=!1;async function pe(){if(B||L||i!==D())return;B=!0;let f=await H({type:"thread",url:location.href,...m});if(B=!1,R!==c||i!==D()||L)return;if(f.login||f.changed){_(),G(f.error??`Sign in to ${T} to view this discussion.`,le),W();return}if(f.error){v.hidden=!1,v.textContent=f.error;return}let x=f.data;p.classList.toggle("can-reply",x.canComment&&x.shared);let M=l?.comments??[],$=M.every((te,he)=>te.id===x.comments[he]?.id);if(!$||M.length!==x.comments.length){let te=!l||p.scrollHeight-p.clientHeight-p.scrollTop<12;$||p.replaceChildren();let he=new Map(x.comments.map(K=>[K.id,K]));for(let K of x.comments.slice($?M.length:0)){let ge=s("div",p,"","byline"),Ce=K.name??"Reader",je=ue(ge,Ce+" \u2197",ne({id:m.linkId,focus:K.id}));je.title=`Open this comment in ${T}`;let Ee=K.parentId&&K.parentId!==m.focus&&he.get(K.parentId);Ee&&s("span",ge,"to "+(Ee.name??"Reader"));let me=s("button",ge,"Reply");me.type="button",me.setAttribute("aria-label","Reply to "+Ce),me.onclick=()=>ae(K.id),s("p",p,K.text)}te&&(p.scrollTop=p.scrollHeight)}l=x,N(),v.hidden=x.canComment||!!y.value,v.textContent="You have view-only access.",X(),Ue(x)}async function Ue(f){if(document.visibilityState!=="visible")return;let x=f.unread.filter($=>!g.has($));for(let $ of[m.focus,...f.comments.map(te=>te.id)])g.add($);if(!x.length)return;if((await H({type:"read",url:location.href,commentIds:x})).data)W();else for(let $ of x)g.delete($)}Ye=window.setInterval(()=>{document.visibilityState==="visible"&&pe()},15e3),await pe(),d.onsubmit=async f=>{if(f.preventDefault(),u.disabled||!l||i!==D())return;L=u.disabled=y.disabled=!0;let x=d.querySelector("fieldset");x&&(x.disabled=!0),u.textContent="Sending\u2026";let M=await H({type:"reply",text:y.value.trim(),parentId:S,shared:l.shared,url:location.href,...m});if(!(R!==c||i!==D())){if(M.login||M.error){v.hidden=!1,v.textContent=M.error??`Sign in to ${T} to reply.`,L=y.disabled=!1,x&&(x.disabled=!1),u.textContent="Send reply",X(),M.changed&&pe();return}_(),G("Reply sent",ne(M.data)),W()}}}function ze(o,e){return Array.from(o.getClientRects()).some(n=>e.clientX>=n.left&&e.clientX<=n.right&&e.clientY>=n.top&&e.clientY<=n.bottom)}function $e(o,e,n){let t=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(e,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,t)+"px"}function Ke(o){if(!o.isTrusted||o.target===j)return;Z?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=e.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){G("Choose a passage shorter than 20,000 characters.");return}if(re)return re(n);let t=n.getBoundingClientRect();ee();let i=s("button",F,"Highlight","tool");Z=i;let a=o instanceof MouseEvent?o.clientX:t.left;$e(i,a-i.offsetWidth/2,t.top>54?t.top-48:t.bottom+8),i.onmousedown=w=>w.preventDefault(),i.onclick=()=>void nt(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var ye=0;function fe(){ye++,U.clear(),we(),O?.remove(),se.remove()}async function W(){let o=++ye,e=Q,n=await H({type:"restore",url:location.href});if(D()!==e||o!==ye||n.error)return;let t=n.data;if(!t){fe(),V&&_();return}U.clear(),O?.remove();let i=Oe();for(let a of t.marks){let w=i(a);w&&U.set(w,{...a,quote:w.toString().trim()})}we(),t.settings.everywhere||t.settings.site?se.remove():(ee(),se.show(t,t.settings.place)),ie?ie(t.links):V?.some(a=>!t.links.includes(a))&&_()}function be(){D()!==Q&&(Q=D(),_(),fe(),W())}if(location.origin==="http://localhost:3000"){let o=()=>void H({type:"sync",url:location.href});o(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&o()});let e=n=>{if(!n.isTrusted||n.button>1||!(n.target instanceof Element))return;let t=n.target.closest("a[data-knotion-original]");t&&H({type:"original",url:t.href})};document.addEventListener("click",e,!0),document.addEventListener("auxclick",e,!0)}else{chrome.runtime.onMessage.addListener((e,n)=>{n.id!==chrome.runtime.id||e.type!=="synced"||(e.switched&&(R&&G(`Your ${T} account changed.`),_(),fe()),be(),W())}),window.addEventListener("pagehide",()=>{_(),fe()}),window.addEventListener("pageshow",e=>{e.persisted&&W()}),window.addEventListener("focus",()=>{R||W()}),document.addEventListener("mouseup",e=>{be(),Ke(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&_(),e.key==="Shift"&&!R&&Ke(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])F.addEventListener(e,n=>{e==="keydown"&&n.key==="Escape"&&Xe(),n.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==j&&Z?.remove()}),window.addEventListener("scroll",()=>{Z?.remove(),O?.remove()},!0);let o;document.addEventListener("click",e=>{if(!e.isTrusted||!U.size||R||e.target===j||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let n=[...U].filter(([t])=>ze(t,e)).map(([,t])=>t);n.length&&Se(n)}),document.addEventListener("mousemove",e=>{if(!(!U.size||R)){for(let[n,t]of U)if(ze(n,e)){if(o===n&&O?.isConnected)return;o=n,O?.remove(),ee(),O=s("div",F,void 0,"tooltip");let i=(t.author.name??"Reader")+" \xB7 Click to discuss";s("strong",O,i),t.text&&s("p",O,t.text),$e(O,e.clientX+10,e.clientY+18);return}O?.remove()}}),window.navigation.addEventListener("currententrychange",be),W()}})();
