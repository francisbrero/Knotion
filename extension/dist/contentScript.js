"use strict";(()=>{var T="HighlightClub";var Ue=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function je(o){let t=(o.split("=")[0]??"").toLowerCase();return t.startsWith("utm_")||Ue.has(t)}function Re(o){let t=new URL(o);return t.search=t.search.slice(1).split("&").filter(n=>n&&!je(n)).join("&"),/^#!|\//.test(t.hash)||(t.hash=""),t.href}async function N(o){try{let t=await chrome.runtime.sendMessage(o);if(t.error==="login")return{login:!0};if(["changed","duplicate"].includes(t.error))return{changed:!0,error:`This link changed. Reopen ${T} to check who can see it.`};if(t.error==="invalid")return{error:"Open a web page to save it."};if(!t.error)return t}catch{}return{error:`Couldn\u2019t reach ${T}. Check your connection and try again.`}}var le=(o,t)=>o+" "+t+(o===1?"":"s"),de="http://localhost:3000/dashboard";function oe({id:o,focus:t}){return de+"/"+encodeURIComponent(o)+(t?"?focus="+encodeURIComponent(t):"")}function Le(o,t,n){o.replaceChildren(new Option("No collection",""));for(let e of t){let i=e.name+(e.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,e.id))}o.onchange=()=>{let e=t.find(i=>i.id===o.value);n.textContent=e?.shared?"Shared with "+e.name:"Only you"},o.onchange()}var I=8,ie=4,Be=8,Ve=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(o=>"[role="+o+"]")].join(),Ge="iframe,embed,object,video",Me=o=>o.width>innerWidth/2&&o.height>innerHeight/2;function Te(o,t,n,e=[]){for(let i of o.querySelectorAll("*")){if(i.shadowRoot&&(n(i.shadowRoot),Te(i.shadowRoot,t,n,e)),!i.matches(Ve))continue;let l=i.matches(Ge);if(l&&getComputedStyle(i).pointerEvents==="none")continue;let b=[...i.getClientRects()].filter(d=>d.width>0&&d.height>0&&d.bottom>0&&d.top<innerHeight&&(d.left<t||d.right>document.documentElement.clientWidth-t)&&(l||!Me(d)));b.length&&i.checkVisibility({checkVisibilityCSS:!0})&&e.push(...b)}return e}function Ae(o,t,n){let e=document.createElement("button"),i=document.createElement("img");i.alt="";let l=document.createElement("span"),b=document.createElement("b");e.append(i,l,b),e.className="marker",e.type="button",e.title="Drag or use the arrow keys to move";let d={right:!0,top:.5},a,h,p=!1,w=()=>Math.max(1,innerHeight-e.offsetHeight-2*I),A=r=>r?document.documentElement.clientWidth-e.offsetWidth-I:I;function y(){let r=e.offsetWidth,c=e.offsetHeight,u=Te(document,I+r+ie,z),v=(R,C)=>{let P=A(R);return u.some(L=>L.left<P+r+ie&&L.right>P-ie&&L.top<C+c+ie&&L.bottom>C-ie)?!1:[[P+r/2,C+c/2],[P,C],[P+r,C],[P,C+c],[P+r,C+c]].every(([L=0,J=0])=>{let _=document.elementsFromPoint(L,J).find(te=>te!==o);return!_||getComputedStyle(_).cursor!=="pointer"||Me(_.getBoundingClientRect())})};return(R,C,P=[1,-1])=>{for(let L=0;L<=innerHeight;L+=Be)for(let J of P){let _=C+J*L;if(_>=I&&_<=I+w()&&v(R,_))return{right:R,y:_}}}}function g(r){a=r,e.style.visibility=r?"visible":"hidden",r&&(e.style.left=r.right?"auto":I+"px",e.style.right=r.right?I+"px":"auto",e.style.top=r.y+"px")}function S(r=!0){if(e.parentNode&&n.mount(),!e.isConnected||h&&p)return;let c=y(),u=r&&a&&c(a.right,a.y,[0]),v=I+d.top*w();g(u||c(d.right,v)||c(!d.right,v))}function k(r){d={right:r.right,top:(r.y-I)/w()},n.move(d)}let H,W=r=>()=>{H??=window.setTimeout(()=>{H=void 0,document.visibilityState==="visible"&&S()},r)},D=W(150),x=new MutationObserver(W(1e3));function z(r){x.observe(r,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]})}function F(){z(document.documentElement),window.addEventListener("scroll",D,{capture:!0,passive:!0}),window.addEventListener("resize",D)}function Y(){x.disconnect(),window.removeEventListener("scroll",D,{capture:!0}),window.removeEventListener("resize",D),window.clearTimeout(H),H=void 0,h=void 0,a=void 0,e.remove()}return e.onpointerdown=r=>{r.button===0&&(p=!1,h={x:r.clientX,y:r.clientY},e.setPointerCapture(r.pointerId))},e.onpointermove=r=>{h&&(Math.hypot(r.clientX-h.x,r.clientY-h.y)>4&&(p=!0),p&&(e.style.right="auto",e.style.left=r.clientX-e.offsetWidth/2+"px",e.style.top=r.clientY-e.offsetHeight/2+"px"))},e.onpointerup=r=>{if(h=void 0,!p)return;let c=r.clientY-e.offsetHeight/2;k({right:r.clientX>innerWidth/2,y:Math.min(I+w(),Math.max(I,c))}),S(!1)},e.onpointercancel=()=>{h=void 0,p=!1,S(!1)},e.onclick=()=>{p?p=!1:n.open()},e.onkeydown=r=>{if(p=!1,!a||!r.key.startsWith("Arrow")||r.altKey||r.ctrlKey||r.metaKey||r.shiftKey)return;let c=y(),u;r.key==="ArrowUp"?u=c(a.right,a.y-24,[-1]):r.key==="ArrowDown"?u=c(a.right,a.y+24,[1]):r.key==="ArrowLeft"?u=c(!1,a.y):u=c(!0,a.y),r.preventDefault(),u&&(g(u),k(u))},{remove:Y,focus:()=>e.focus({preventScroll:!0}),show({comments:r,unread:c},u){let v=!u||u.right===d.right&&u.top===d.top;u&&(d=u),l.textContent=String(r),b.textContent=c>99?"99+":String(c),b.hidden=!c,e.setAttribute("aria-label",le(r,"comment")+(c?`, ${c} unread`:"")+". Open discussions on this page"),e.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),t.prepend(e),F()),S(v)}}}function He(o){let t=[];for(let n=o;n&&n!==document;n=n.parentNode){let e=1;for(let l=n.previousSibling;l;l=l.previousSibling)l.nodeName===n.nodeName&&e++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();t.unshift(i+"["+e+"]")}return"/"+t.join("/")}function _e(o){return{startContainer:He(o.startContainer),startOffset:o.startOffset,endContainer:He(o.endContainer),endOffset:o.endOffset}}function Pe(o){let t=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(t)?document.evaluate(t,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Je(o,t){try{let n=JSON.parse(o),e=Pe(n.startContainer),i=Pe(n.endContainer);if(!e||!i)return;let l=document.createRange();if(l.setStart(e,n.startOffset),l.setEnd(i,n.endOffset),!l.collapsed&&(!t||l.toString().trim()===t))return l}catch{}}function Qe(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),t=[],n="";for(;o.nextNode();){let e=o.currentNode;if(e.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){n+="\0";continue}e.nodeValue&&(t.push({node:e,offset:n.length}),n+=e.nodeValue)}return{text:n,nodes:t}}function Ne(){let o;return({rangeSelector:t,quote:n,rangeStart:e,rangeEnd:i})=>{if(t){let g=Je(t,n);if(g)return g}if(!n||!document.body)return;o??=Qe();let{text:l,nodes:b}=o,d=l.indexOf(n);if(d<0||l.lastIndexOf(n)!==d)return;let a=!t&&e!=null&&i!=null&&e>=0&&e<i&&i<=n.length,h=d+(a?e:0),p=d+(a?i:n.length),w=b.findLast(g=>g.offset<=h),A=b.findLast(g=>g.offset<p);if(!w||!A)return;let y=document.createRange();return y.setStart(w.node,h-w.offset),y.setEnd(A.node,p-A.offset),y}}var Ie=`:host {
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
`;var B=document.createElement("div"),V=B.attachShadow({mode:"closed"}),Ke=new CSSStyleSheet;Ke.replaceSync(Ie);V.adoptedStyleSheets=[Ke];B.style.setProperty("all","initial","important");B.style.setProperty("display","contents","important");var j=new Map,q=()=>Re(location.href),Q=q(),re,ve=!1,ce=!1,Z,E,qe,se,K,Oe=!1;function s(o,t,n,e){let i=document.createElement(o);return e&&(i.className=e),n&&(i.textContent=n),t.appendChild(i),i}function ee(){if(B.isConnected||document.documentElement.appendChild(B),!Oe){Oe=!0;for(let[o,t]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+t+".woff2"),e=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(e),e.load().catch(()=>{})}}}function ue(o,t,n,e){let i=s("a",o,t,e);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function G(o,t){ee(),V.querySelector(".toast")?.remove();let n=s("div",V,o,"toast");n.setAttribute("role","status"),t&&ue(n,`View in ${T} \u2197`,t),setTimeout(()=>n.remove(),5e3)}function we(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...j.keys()))}var ae=Ae(B,V,{mount:ee,open:()=>void Ye(),move:o=>void N({type:"marker",url:location.href,place:o})});function O(){window.clearInterval(qe),se=void 0,re=void 0,ve=ce=!1,E?.remove(),E=void 0,Z?.remove(),Z=void 0,K?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function We(){let o=ce;O(),o&&ae.focus()}function ke(o){O(),ee();let t=s("aside",V,"","panel");E=t,t.setAttribute("role","dialog"),t.setAttribute("aria-label",o);let n=s("header",t),e=s("div",n,"","brand"),i=s("img",e);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),e.append(T);let l=s("button",n,"\xD7","close");return l.setAttribute("aria-label","Close"),l.onclick=We,t}function xe(o,t,n,e){let i=s("label",o),l=s("input",i);return l.name="destination",l.type="radio",l.checked=n,l.onchange=()=>{l.checked&&e()},s("span",i,t),l}async function et(o){let t=o,n=Q,e=ke(`Save a highlight to ${T}`),i=s("form",e);s("h2",i,"Highlight");let l=s("blockquote",i);s("p",i,"Select a different phrase on the page to change the highlight.");let b=s("label",i,"Add a note"),d=s("textarea",b);d.maxLength=1e4,d.rows=2,d.placeholder="What stood out?";let a=s("fieldset",i);s("legend",a,"Save to"),a.hidden=!0;let h=s("label",i,"Collection"),p=s("select",h);h.hidden=!0;let w=s("p",i);w.setAttribute("role","alert"),w.hidden=!0;let A=s("footer",i),y=s("small",A,"Checking your library\u2026"),g=s("button",A,"Save highlight");g.disabled=!0;let S=!1,k,H=r=>{w.hidden=!1,w.textContent=r};se=r=>{if(S)return;t=r,l.textContent=r.toString().trim();let c=r.getBoundingClientRect();e.classList.toggle("left",c.left+c.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(r))},se(t),window.getSelection()?.removeAllRanges(),d.focus({preventScroll:!0});function W(){y.textContent="Sign in, then reopen the highlight.",g.hidden=!0,ue(A,"Sign in \u2197",de,"action")}let D=await N({type:"prepare",url:location.href});if(E!==e)return;if(D.login)return W();if(D.error){y.textContent="",H(D.error);return}let{personal:x,discussions:z,choices:F}=D.data;(x||z.length)&&$(),x||Le(p,F,y);let Y=r=>{k=r,h.hidden=!!k,k?y.textContent=k.audience:p.dispatchEvent(new Event("change"))};if(z.length){a.hidden=!1,xe(a,"My library",!0,()=>Y(x));for(let r of z){let c=xe(a,"Shared by "+(r.owner??"a reader")+(r.canComment?"":" \xB7 View only"),!1,()=>Y(r));c.disabled=!r.canComment}}Y(x),g.disabled=!1,i.onsubmit=async r=>{if(r.preventDefault(),S)return;if(q()!==n||t.toString().trim()!==l.textContent){H("This page changed. Select the passage again.");return}S=d.disabled=p.disabled=a.disabled=g.disabled=!0,w.hidden=!0,g.textContent="Saving\u2026";let c=d.value.trim(),u=_e(t),v=await N({type:"highlight",url:location.href,title:document.title,quote:l.textContent,text:c,range:u,collectionId:!k&&p.value?p.value:null,linkId:k?.id,shared:k?.shared??!!F.find(R=>R.id===p.value)?.shared});if(S=d.disabled=p.disabled=a.disabled=g.disabled=!1,g.textContent="Save highlight",v.login)return W();if(v.error)return H(v.error);E===e&&O(),q()===n&&(j.set(t,{text:c,quote:l.textContent,id:v.data.focus,linkId:v.data.id,author:v.data.author,owner:k&&k!==x?k.owner??"a reader":null}),we(),G("Highlight saved",oe(v.data)),$())}}async function Ye(){let o=Q,t=ke("Discussions on this page");ce=ve=!0,re=[];let n=s("div",t,"","discussions"),e=s("h2",n,"Discussions on this page");e.tabIndex=-1,e.focus({preventScroll:!0});let i=s("p",n,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let l=await N({type:"discussions",url:location.href});if(E!==t||o!==q())return;if(l.login||l.error){i.textContent=l.error??`Sign in to ${T} to view discussions.`;return}let b=l.data;b.length?i.remove():i.textContent="No discussions yet. Select a passage on the page to start one.";for(let a of b){let h=s("button",n,"","thread-item"),p=a.author.name??"Reader";a.note?s("span",h,a.text||"Page note"):s("q",h,a.quote??"Saved selection"),s("small",h,[a.note?"Page note by "+p:p,a.owner&&"Shared by "+a.owner,le(a.comments,"comment")].filter(Boolean).join(" \xB7 ")),a.unread&&s("b",h,a.unread+" unread"),h.onclick=()=>{Se([a]),ce=!0}}let d=s("footer",n,"","hide-marker");for(let[a,h]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])s("button",d,a,"quiet").onclick=async()=>{let p=await N({type:"marker",url:location.href,hide:h});if(p.error)return G(p.error);ae.remove(),E===t&&O(),G("Marker hidden. Use the toolbar button to show it again.")}}async function Se(o,t=0,n=new Map){let e=o[t];if(!e)return;let i=Q,l=e.note?"page note":"highlight",b=e.note?"Page note":"Highlight discussion",d=ke(b);re=o.map(f=>f.linkId);let a=s("form",d),h={linkId:e.linkId,focus:e.id},p=new Set;if(s("h2",a,b),o.length>1){let f=s("fieldset",a);s("legend",f,"Overlapping highlights ("+o.length+")"),o.forEach((m,M)=>xe(f,(m.owner?"Shared by "+m.owner:"My library")+" \xB7 "+(m.text||m.quote||"Highlight").slice(0,60),M===t,()=>void Se(o,M,n)))}e.note||s("blockquote",a,e.quote??"Saved selection");let w=ue(a,`Open discussion in ${T} \u2197`,oe({id:e.linkId,focus:e.id})),A=a.querySelector("input:checked");A?A.focus():w.focus({preventScroll:!0});let y=s("p",a,"Loading discussion\u2026","thread-status");y.setAttribute("role","status");let g=s("div",a,"","thread");g.setAttribute("role","log");let S=s("div",a,"","reply-target");S.hidden=!0;let k=s("span",S),H=s("button",S,"\xD7","close");H.type="button",H.setAttribute("aria-label","Reply to the "+l+" instead");let W=s("label",a),D=s("span",W,"Reply to this "+l),x=s("textarea",W);x.maxLength=1e4,x.rows=2,x.placeholder="Write a reply\u2026",x.value=n.get(e.id)?.text??"";let z=s("label",a,"","review"),F=s("input",z);F.type="checkbox",z.append(" This article is now shared. Allow invited readers to see this draft.");let Y=s("footer",a),r=s("small",Y),c=s("button",Y,"Send reply");c.disabled=W.hidden=Y.hidden=z.hidden=!0;let u,v=n.get(e.id)?.parentId,R=!1,C=()=>{if(!u)return;let f=u.shared&&n.get(e.id)?.startedPrivate;f||(F.checked=!1),z.hidden=!f||!u.canComment,W.hidden=Y.hidden=!u.canComment&&!x.value,c.disabled=R||!u.canComment||!x.value.trim()||!!f&&!F.checked,r.textContent=u.canComment?u.audience:"You have view-only access."};F.onchange=C;let P=()=>{u&&(x.value?n.set(e.id,{text:x.value,parentId:v,startedPrivate:!u.shared||!!n.get(e.id)?.startedPrivate}):n.delete(e.id),C())};x.oninput=P;function L(){let f=u?.comments.find(m=>m.id===v);S.hidden=!f,D.textContent=f?"Your reply":"Reply to this "+l,k.textContent=f?"Replying to "+(f.name??"Reader")+" \xB7 "+f.text:""}function J(f){R||(v=f,L(),P(),x.focus())}H.onclick=()=>J(),x.onkeydown=f=>{f.key==="Enter"&&(f.metaKey||f.ctrlKey)&&(f.preventDefault(),a.requestSubmit())};let _=!1;async function te(){if(_||R||i!==q())return;_=!0;let f=await N({type:"thread",url:location.href,...h});if(_=!1,E!==d||i!==q()||R)return;if(f.login||f.changed){O(),G(f.error??`Sign in to ${T} to view this discussion.`,de),$();return}if(f.error){y.hidden=!1,y.textContent=f.error;return}let m=f.data;g.classList.toggle("can-reply",m.canComment&&m.shared);let M=u?.comments??[],U=M.every((ne,pe)=>ne.id===m.comments[pe]?.id);if(!U||M.length!==m.comments.length){let ne=!u||g.scrollHeight-g.clientHeight-g.scrollTop<12;U||g.replaceChildren();let pe=new Map(m.comments.map(X=>[X.id,X]));for(let X of m.comments.slice(U?M.length:0)){let he=s("div",g,"","byline"),Ce=X.name??"Reader",Fe=ue(he,Ce+" \u2197",oe({id:h.linkId,focus:X.id}));Fe.title=`Open this comment in ${T}`;let Ee=X.parentId&&X.parentId!==h.focus&&pe.get(X.parentId);Ee&&s("span",he,"to "+(Ee.name??"Reader"));let ge=s("button",he,"Reply");ge.type="button",ge.setAttribute("aria-label","Reply to "+Ce),ge.onclick=()=>J(X.id),s("p",g,X.text)}ne&&(g.scrollTop=g.scrollHeight)}u=m,L(),y.hidden=m.canComment||!!x.value,y.textContent="You have view-only access.",C(),$e(m)}async function $e(f){if(document.visibilityState!=="visible")return;let m=f.unread.filter(U=>!p.has(U));for(let U of[h.focus,...f.comments.map(ne=>ne.id)])p.add(U);if(!m.length)return;if((await N({type:"read",url:location.href,commentIds:m})).data)$();else for(let U of m)p.delete(U)}qe=window.setInterval(()=>{document.visibilityState==="visible"&&te()},15e3),await te(),a.onsubmit=async f=>{if(f.preventDefault(),c.disabled||!u||i!==q())return;R=c.disabled=x.disabled=!0;let m=a.querySelector("fieldset");m&&(m.disabled=!0),c.textContent="Sending\u2026";let M=await N({type:"reply",text:x.value.trim(),parentId:v,shared:u.shared,url:location.href,...h});if(!(E!==d||i!==q())){if(M.login||M.error){y.hidden=!1,y.textContent=M.error??`Sign in to ${T} to reply.`,R=x.disabled=!1,m&&(m.disabled=!1),c.textContent="Send reply",C(),M.changed&&te();return}O(),G("Reply sent",oe(M.data)),$()}}}function De(o,t){return Array.from(o.getClientRects()).some(n=>t.clientX>=n.left&&t.clientX<=n.right&&t.clientY>=n.top&&t.clientY<=n.bottom)}function Xe(o,t,n){let e=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(t,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,e)+"px"}function ze(o){if(!o.isTrusted||o.target===B)return;Z?.remove();let t=window.getSelection();if(!t?.rangeCount||t.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=t.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){G("Choose a passage shorter than 20,000 characters.");return}if(se)return se(n);let e=n.getBoundingClientRect();ee();let i=s("button",V,"Highlight","tool");Z=i;let l=o instanceof MouseEvent?o.clientX:e.left;Xe(i,l-i.offsetWidth/2,e.top>54?e.top-48:e.bottom+8),i.onmousedown=b=>b.preventDefault(),i.onclick=()=>void et(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var ye=0,me="";function fe(){ye++,j.clear(),we(),K?.remove(),ae.remove()}async function $(){let o=++ye,t=Q,n=await N({type:"restore",url:location.href});if(q()!==t||o!==ye||n.error)return;let e=n.data,i=me;if(me=JSON.stringify(e&&[e.links,e.comments,e.unread,e.marks.length]),!e){fe(),re&&O();return}j.clear(),K?.remove();let l=Ne();for(let b of e.marks){let d=l(b);d&&j.set(d,{...b,quote:d.toString().trim()})}we(),e.settings.everywhere||e.settings.site?ae.remove():(ee(),ae.show(e,e.settings.place)),ve?me!==i&&Ye():re?.some(b=>!e.links.includes(b))&&O()}function be(){q()!==Q&&(Q=q(),O(),fe(),$())}if(location.origin==="http://localhost:3000"){let o=()=>void N({type:"sync",url:location.href});o(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&o()});let t=n=>{if(!n.isTrusted||n.button>1||!(n.target instanceof Element))return;let e=n.target.closest("a[data-knotion-original]");e&&N({type:"original",url:e.href})};document.addEventListener("click",t,!0),document.addEventListener("auxclick",t,!0)}else{chrome.runtime.onMessage.addListener((t,n)=>{n.id!==chrome.runtime.id||t.type!=="synced"||(t.switched&&(E&&G(`Your ${T} account changed.`),O(),fe()),be(),$())}),window.addEventListener("pagehide",()=>{O(),fe()}),window.addEventListener("pageshow",t=>{t.persisted&&$()}),window.addEventListener("focus",()=>{E||$()}),document.addEventListener("mouseup",t=>{be(),ze(t)}),document.addEventListener("keyup",t=>{t.key==="Escape"&&O(),t.key==="Shift"&&!E&&ze(t)});for(let t of["keydown","keyup","keypress","beforeinput","input"])V.addEventListener(t,n=>{t==="keydown"&&n.key==="Escape"&&We(),n.stopPropagation()});document.addEventListener("mousedown",t=>{t.target!==B&&Z?.remove()}),window.addEventListener("scroll",()=>{Z?.remove(),K?.remove()},!0);let o;document.addEventListener("click",t=>{if(!t.isTrusted||!j.size||E||t.target===B||!window.getSelection()?.isCollapsed||t.defaultPrevented||t.target instanceof Element&&t.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let n=[...j].filter(([e])=>De(e,t)).map(([,e])=>e);n.length&&Se(n)}),document.addEventListener("mousemove",t=>{if(!(!j.size||E)){for(let[n,e]of j)if(De(n,t)){if(o===n&&K?.isConnected)return;o=n,K?.remove(),ee(),K=s("div",V,void 0,"tooltip");let i=(e.author.name??"Reader")+" \xB7 Click to discuss";s("strong",K,i),e.text&&s("p",K,e.text),Xe(K,t.clientX+10,t.clientY+18);return}K?.remove()}}),window.navigation.addEventListener("currententrychange",be),$()}})();
