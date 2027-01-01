"use strict";(()=>{var A="HighlightClub";var Fe=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function Ue(o){let t=(o.split("=")[0]??"").toLowerCase();return t.startsWith("utm_")||Fe.has(t)}function Ee(o){let t=new URL(o);return t.search=t.search.slice(1).split("&").filter(n=>n&&!Ue(n)).join("&"),/^#!?\//.test(t.hash)||(t.hash=""),t.href}async function _(o){try{let t=await chrome.runtime.sendMessage(o);if(t.error==="login")return{login:!0};if(["changed","duplicate"].includes(t.error))return{changed:!0,error:`This link changed. Reopen ${A} to check who can see it.`};if(t.error==="invalid")return{error:"Open a web page to save it."};if(!t.error)return t}catch{}return{error:`Couldn\u2019t reach ${A}. Check your connection and try again.`}}var ae=(o,t)=>o+" "+t+(o===1?"":"s"),se="http://localhost:3000/dashboard";function ne({id:o,focus:t}){return se+"/"+encodeURIComponent(o)+(t?"?focus="+encodeURIComponent(t):"")}function Re(o,t,n){o.replaceChildren(new Option("No collection",""));for(let e of t){let i=e.name+(e.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,e.id))}o.onchange=()=>{let e=t.find(i=>i.id===o.value);n.textContent=e?.shared?"Shared with "+e.name:"Only you"},o.onchange()}var I=8,oe=4,je=8,Ve=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(o=>"[role="+o+"]")].join(),Le=o=>o.width>innerWidth/2&&o.height>innerHeight/2;function Te(o,t,n=[]){for(let e of o.querySelectorAll("*")){if(e.shadowRoot&&Te(e.shadowRoot,t,n),!e.matches(Ve))continue;let i=[...e.getClientRects()].filter(l=>l.width>0&&l.height>0&&l.bottom>0&&l.top<innerHeight&&(l.left<t||l.right>document.documentElement.clientWidth-t)&&!Le(l));i.length&&e.checkVisibility({checkVisibilityCSS:!0})&&n.push(...i)}return n}function Me(o,t,n){let e=document.createElement("button"),i=document.createElement("img");i.alt="";let l=document.createElement("span"),y=document.createElement("b");e.append(i,l,y),e.className="marker",e.type="button",e.title="Drag or use the arrow keys to move";let f={right:!0,top:.5},s,h,p=!1,S=()=>Math.max(1,innerHeight-e.offsetHeight-2*I),H=a=>a?document.documentElement.clientWidth-e.offsetWidth-I:I;function v(){let a=e.offsetWidth,d=e.offsetHeight,c=Te(document,I+a+oe),x=(k,w)=>{let R=H(k);return c.some(T=>T.left<R+a+oe&&T.right>R-oe&&T.top<w+d+oe&&T.bottom>w-oe)?!1:[[R+a/2,w+d/2],[R,w],[R+a,w],[R,w+d],[R+a,w+d]].every(([T=0,G=0])=>{let O=document.elementsFromPoint(T,G).find(te=>te!==o);return!O||getComputedStyle(O).cursor!=="pointer"||Le(O.getBoundingClientRect())})};return(k,w,R=[1,-1])=>{for(let T=0;T<=innerHeight;T+=je)for(let G of R){let O=w+G*T;if(O>=I&&O<=I+S()&&x(k,O))return{right:k,y:O}}}}function g(a){s=a,e.style.visibility=a?"visible":"hidden",a&&(e.style.left=a.right?"auto":I+"px",e.style.right=a.right?I+"px":"auto",e.style.top=a.y+"px")}function E(a=!0){if(e.parentNode&&n.mount(),!e.isConnected||h&&p)return;let d=v(),c=a&&s&&d(s.right,s.y,[0]),x=I+f.top*S();g(c||d(f.right,x)||d(!f.right,x))}function C(a){f={right:a.right,top:(a.y-I)/S()},n.move(f)}let P,q=a=>()=>{P??=window.setTimeout(()=>{P=void 0,document.visibilityState==="visible"&&E()},a)},N=q(150),b=new MutationObserver(q(1e3));function W(){b.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),window.addEventListener("scroll",N,{capture:!0,passive:!0}),window.addEventListener("resize",N)}function X(){b.disconnect(),window.removeEventListener("scroll",N,{capture:!0}),window.removeEventListener("resize",N),window.clearTimeout(P),P=void 0,h=void 0,s=void 0,e.remove()}return e.onpointerdown=a=>{a.button===0&&(p=!1,h={x:a.clientX,y:a.clientY},e.setPointerCapture(a.pointerId))},e.onpointermove=a=>{h&&(Math.hypot(a.clientX-h.x,a.clientY-h.y)>4&&(p=!0),p&&(e.style.right="auto",e.style.left=a.clientX-e.offsetWidth/2+"px",e.style.top=a.clientY-e.offsetHeight/2+"px"))},e.onpointerup=a=>{if(h=void 0,!p)return;let d=a.clientY-e.offsetHeight/2;C({right:a.clientX>innerWidth/2,y:Math.min(I+S(),Math.max(I,d))}),E(!1)},e.onpointercancel=()=>{h=void 0,p=!1,E(!1)},e.onclick=()=>{p?p=!1:n.open()},e.onkeydown=a=>{if(p=!1,!s||!a.key.startsWith("Arrow")||a.altKey||a.ctrlKey||a.metaKey||a.shiftKey)return;let d=v(),c;a.key==="ArrowUp"?c=d(s.right,s.y-24,[-1]):a.key==="ArrowDown"?c=d(s.right,s.y+24,[1]):a.key==="ArrowLeft"?c=d(!1,s.y):c=d(!0,s.y),a.preventDefault(),c&&(g(c),C(c))},{remove:X,focus:()=>e.focus({preventScroll:!0}),show({comments:a,unread:d},c){let x=!c||c.right===f.right&&c.top===f.top;c&&(f=c),l.textContent=String(a),y.textContent=d>99?"99+":String(d),y.hidden=!d,e.setAttribute("aria-label",ae(a,"comment")+(d?`, ${d} unread`:"")+". Open discussions on this page"),e.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),t.prepend(e),W()),E(x)}}}function Ae(o){let t=[];for(let n=o;n&&n!==document;n=n.parentNode){let e=1;for(let l=n.previousSibling;l;l=l.previousSibling)l.nodeName===n.nodeName&&e++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();t.unshift(i+"["+e+"]")}return"/"+t.join("/")}function Pe(o){return{startContainer:Ae(o.startContainer),startOffset:o.startOffset,endContainer:Ae(o.endContainer),endOffset:o.endOffset}}function He(o){let t=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(t)?document.evaluate(t,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Be(o,t){try{let n=JSON.parse(o),e=He(n.startContainer),i=He(n.endContainer);if(!e||!i)return;let l=document.createRange();if(l.setStart(e,n.startOffset),l.setEnd(i,n.endOffset),!l.collapsed&&(!t||l.toString().trim()===t))return l}catch{}}function Ge(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),t=[],n="";for(;o.nextNode();){let e=o.currentNode;if(e.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){n+="\0";continue}e.nodeValue&&(t.push({node:e,offset:n.length}),n+=e.nodeValue)}return{text:n,nodes:t}}function _e(){let o;return({rangeSelector:t,quote:n,rangeStart:e,rangeEnd:i})=>{if(t){let g=Be(t,n);if(g)return g}if(!n||!document.body)return;o??=Ge();let{text:l,nodes:y}=o,f=l.indexOf(n);if(f<0||l.lastIndexOf(n)!==f)return;let s=!t&&e!=null&&i!=null&&e>=0&&e<i&&i<=n.length,h=f+(s?e:0),p=f+(s?i:n.length),S=y.findLast(g=>g.offset<=h),H=y.findLast(g=>g.offset<p);if(!S||!H)return;let v=document.createRange();return v.setStart(S.node,h-S.offset),v.setEnd(H.node,p-H.offset),v}}var Ie=`:host {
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
`;var j=document.createElement("div"),V=j.attachShadow({mode:"closed"}),ze=new CSSStyleSheet;ze.replaceSync(Ie);V.adoptedStyleSheets=[ze];j.style.setProperty("all","initial","important");j.style.setProperty("display","contents","important");var F=new Map,z=()=>Ee(location.href),J=z(),Q,xe=!1,le=!1,Z,L,Ke,ie,D,Ne=!1;function r(o,t,n,e){let i=document.createElement(o);return e&&(i.className=e),n&&(i.textContent=n),t.appendChild(i),i}function ee(){if(j.isConnected||document.documentElement.appendChild(j),!Ne){Ne=!0;for(let[o,t]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+t+".woff2"),e=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(e),e.load().catch(()=>{})}}}function de(o,t,n,e){let i=r("a",o,t,e);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function B(o,t){ee(),V.querySelector(".toast")?.remove();let n=r("div",V,o,"toast");n.setAttribute("role","status"),t&&de(n,`View in ${A} \u2197`,t),setTimeout(()=>n.remove(),5e3)}function ye(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...F.keys()))}var re=Me(j,V,{mount:ee,open:()=>void We(),move:o=>void _({type:"marker",url:location.href,place:o})});function K(){window.clearInterval(Ke),ie=void 0,Q=void 0,xe=le=!1,L?.remove(),L=void 0,Z?.remove(),Z=void 0,D?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function qe(){let o=le;K(),o&&re.focus()}function ve(o){K(),ee();let t=r("aside",V,"","panel");L=t,t.setAttribute("role","dialog"),t.setAttribute("aria-label",o);let n=r("header",t),e=r("div",n,"","brand"),i=r("img",e);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),e.append(A);let l=r("button",n,"\xD7","close");return l.setAttribute("aria-label","Close"),l.onclick=qe,t}function me(o,t,n,e){let i=r("label",o),l=r("input",i);return l.name="destination",l.type="radio",l.checked=n,l.onchange=()=>{l.checked&&e()},r("span",i,t),l}async function Qe(o){let t=o,n=J,e=ve(`Save a highlight to ${A}`),i=r("form",e);r("h2",i,"Highlight");let l=r("blockquote",i);r("p",i,"Select a different phrase on the page to change the highlight.");let y=r("label",i,"Add a note"),f=r("textarea",y);f.maxLength=1e4,f.rows=2,f.placeholder="What stood out?";let s=r("fieldset",i);r("legend",s,"Save to"),s.hidden=!0;let h=r("label",i,"Collection"),p=r("select",h);h.hidden=!0;let S=r("p",i);S.setAttribute("role","alert"),S.hidden=!0;let H=r("footer",i),v=r("small",H,"Checking your library\u2026"),g=r("button",H,"Save highlight");g.disabled=!0;let E=!1,C,P=d=>{S.hidden=!1,S.textContent=d};ie=d=>{if(E)return;t=d,l.textContent=d.toString().trim();let c=d.getBoundingClientRect();e.classList.toggle("left",c.left+c.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(d))},ie(t),window.getSelection()?.removeAllRanges(),f.focus({preventScroll:!0});function q(){v.textContent="Sign in, then reopen the highlight.",g.hidden=!0,de(H,"Sign in \u2197",se,"action")}let N=await _({type:"prepare",url:location.href});if(L!==e)return;if(N.login)return q();if(N.error){v.textContent="",P(N.error);return}let{personal:b,discussions:W,choices:X}=N.data;(b||W.length)&&U(),b||Re(p,X,v);let a=d=>{C=d,h.hidden=!!C,C?v.textContent=C.audience:p.dispatchEvent(new Event("change"))};if(W.length){s.hidden=!1,me(s,"My library",!0,()=>a(b));for(let d of W){let c=me(s,"Shared by "+(d.owner??"a reader")+(d.canComment?"":" \xB7 View only"),!1,()=>a(d));c.disabled=!d.canComment}}a(b),g.disabled=!1,i.onsubmit=async d=>{if(d.preventDefault(),E)return;if(z()!==n||t.toString().trim()!==l.textContent){P("This page changed. Select the passage again.");return}E=f.disabled=p.disabled=s.disabled=g.disabled=!0,S.hidden=!0,g.textContent="Saving\u2026";let c=f.value.trim(),x=Pe(t),k=await _({type:"highlight",url:location.href,title:document.title,quote:l.textContent,text:c,range:x,collectionId:!C&&p.value?p.value:null,linkId:C?.id,shared:C?.shared??!!X.find(w=>w.id===p.value)?.shared});if(E=f.disabled=p.disabled=s.disabled=g.disabled=!1,g.textContent="Save highlight",k.login)return q();if(k.error)return P(k.error);L===e&&K(),z()===n&&(F.set(t,{text:c,quote:l.textContent,id:k.data.focus,linkId:k.data.id,author:k.data.author,owner:C&&C!==b?C.owner??"a reader":null}),ye(),B("Highlight saved",ne(k.data)),U())}}async function We(){let o=J,t=ve("Discussions on this page");le=xe=!0,Q=[];let n=r("div",t,"","discussions"),e=r("h2",n,"Discussions on this page");e.tabIndex=-1,e.focus({preventScroll:!0});let i=r("p",n,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let l=await _({type:"discussions",url:location.href});if(L!==t||o!==z())return;if(l.login||l.error){i.textContent=l.error??`Sign in to ${A} to view discussions.`;return}let y=l.data;Q=y.map(s=>s.linkId),y.length?i.remove():i.textContent="No discussions yet. Select a passage on the page to start one.";for(let s of y){let h=r("button",n,"","thread-item"),p=s.author.name??"Reader";s.note?r("span",h,s.text||"Page note"):r("q",h,s.quote??"Saved selection"),r("small",h,[s.note?"Page note by "+p:p,s.owner&&"Shared by "+s.owner,ae(s.comments,"comment")].filter(Boolean).join(" \xB7 ")),s.unread&&r("b",h,s.unread+" unread"),h.onclick=()=>{we([s]),le=!0}}let f=r("footer",n,"","hide-marker");for(let[s,h]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])r("button",f,s,"quiet").onclick=async()=>{let p=await _({type:"marker",url:location.href,hide:h});if(p.error)return B(p.error);re.remove(),L===t&&K(),B("Marker hidden. Use the toolbar button to show it again.")}}async function we(o,t=0,n=new Map){let e=o[t];if(!e)return;let i=J,l=e.note?"page note":"highlight",y=e.note?"Page note":"Highlight discussion",f=ve(y);Q=o.map(u=>u.linkId);let s=r("form",f),h={linkId:e.linkId,focus:e.id},p=new Set;if(r("h2",s,y),o.length>1){let u=r("fieldset",s);r("legend",u,"Overlapping highlights ("+o.length+")"),o.forEach((m,M)=>me(u,(m.owner?"Shared by "+m.owner:"My library")+" \xB7 "+(m.text||m.quote||"Highlight").slice(0,60),M===t,()=>void we(o,M,n)))}e.note||r("blockquote",s,e.quote??"Saved selection");let S=de(s,`Open discussion in ${A} \u2197`,ne({id:e.linkId,focus:e.id})),H=s.querySelector("input:checked");H?H.focus():S.focus({preventScroll:!0});let v=r("p",s,"Loading discussion\u2026","thread-status");v.setAttribute("role","status");let g=r("div",s,"","thread");g.setAttribute("role","log");let E=r("div",s,"","reply-target");E.hidden=!0;let C=r("span",E),P=r("button",E,"\xD7","close");P.type="button",P.setAttribute("aria-label","Reply to the "+l+" instead");let q=r("label",s),N=r("span",q,"Reply to this "+l),b=r("textarea",q);b.maxLength=1e4,b.rows=2,b.placeholder="Write a reply\u2026",b.value=n.get(e.id)?.text??"";let W=r("label",s,"","review"),X=r("input",W);X.type="checkbox",W.append(" This article is now shared. Allow invited readers to see this draft.");let a=r("footer",s),d=r("small",a),c=r("button",a,"Send reply");c.disabled=q.hidden=a.hidden=W.hidden=!0;let x,k=n.get(e.id)?.parentId,w=!1,R=()=>{if(!x)return;let u=x.shared&&n.get(e.id)?.startedPrivate;u||(X.checked=!1),W.hidden=!u||!x.canComment,q.hidden=a.hidden=!x.canComment&&!b.value,c.disabled=w||!x.canComment||!b.value.trim()||!!u&&!X.checked,d.textContent=x.canComment?x.audience:"You have view-only access."};X.onchange=R;let T=()=>{x&&(b.value?n.set(e.id,{text:b.value,parentId:k,startedPrivate:!x.shared||!!n.get(e.id)?.startedPrivate}):n.delete(e.id),R())};b.oninput=T;function G(){let u=x?.comments.find(m=>m.id===k);E.hidden=!u,N.textContent=u?"Your reply":"Reply to this "+l,C.textContent=u?"Replying to "+(u.name??"Reader")+" \xB7 "+u.text:""}function O(u){w||(k=u,G(),T(),b.focus())}P.onclick=()=>O(),b.onkeydown=u=>{u.key==="Enter"&&(u.metaKey||u.ctrlKey)&&(u.preventDefault(),s.requestSubmit())};let te=!1;async function ce(){if(te||w||i!==z())return;te=!0;let u=await _({type:"thread",url:location.href,...h});if(te=!1,L!==f||i!==z()||w)return;if(u.login||u.changed){K(),B(u.error??`Sign in to ${A} to view this discussion.`,se),U();return}if(u.error){v.hidden=!1,v.textContent=u.error;return}let m=u.data;g.classList.toggle("can-reply",m.canComment&&m.shared);let M=x?.comments??[],$=M.every((ue,fe)=>ue.id===m.comments[fe]?.id);if(!$||M.length!==m.comments.length){let ue=!x||g.scrollHeight-g.clientHeight-g.scrollTop<12;$||g.replaceChildren();let fe=new Map(m.comments.map(Y=>[Y.id,Y]));for(let Y of m.comments.slice($?M.length:0)){let pe=r("div",g,"","byline"),Se=Y.name??"Reader",$e=de(pe,Se+" \u2197",ne({id:h.linkId,focus:Y.id}));$e.title=`Open this comment in ${A}`;let Ce=Y.parentId&&Y.parentId!==h.focus&&fe.get(Y.parentId);Ce&&r("span",pe,"to "+(Ce.name??"Reader"));let he=r("button",pe,"Reply");he.type="button",he.setAttribute("aria-label","Reply to "+Se),he.onclick=()=>O(Y.id),r("p",g,Y.text)}ue&&(g.scrollTop=g.scrollHeight)}x=m,G(),v.hidden=m.canComment||!!b.value,v.textContent="You have view-only access.",R(),Xe(m)}async function Xe(u){if(document.visibilityState!=="visible")return;let m=u.unread.filter($=>!p.has($));if(!m.length)return;for(let $ of m)p.add($);if((await _({type:"read",url:location.href,commentIds:m})).data)U();else for(let $ of m)p.delete($)}Ke=window.setInterval(()=>{document.visibilityState==="visible"&&ce()},15e3),await ce(),s.onsubmit=async u=>{if(u.preventDefault(),c.disabled||!x||i!==z())return;w=c.disabled=b.disabled=!0;let m=s.querySelector("fieldset");m&&(m.disabled=!0),c.textContent="Sending\u2026";let M=await _({type:"reply",text:b.value.trim(),parentId:k,shared:x.shared,url:location.href,...h});if(!(L!==f||i!==z())){if(M.login||M.error){v.hidden=!1,v.textContent=M.error??`Sign in to ${A} to reply.`,w=b.disabled=!1,m&&(m.disabled=!1),c.textContent="Send reply",R(),M.changed&&ce();return}K(),B("Reply sent",ne(M.data)),U()}}}function Oe(o,t){return Array.from(o.getClientRects()).some(n=>t.clientX>=n.left&&t.clientX<=n.right&&t.clientY>=n.top&&t.clientY<=n.bottom)}function Ye(o,t,n){let e=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(t,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,e)+"px"}function De(o){if(!o.isTrusted||o.target===j)return;Z?.remove();let t=window.getSelection();if(!t?.rangeCount||t.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=t.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){B("Choose a passage shorter than 20,000 characters.");return}if(ie)return ie(n);let e=n.getBoundingClientRect();ee();let i=r("button",V,"Highlight","tool");Z=i;let l=o instanceof MouseEvent?o.clientX:e.left;Ye(i,l-i.offsetWidth/2,e.top>54?e.top-48:e.bottom+8),i.onmousedown=y=>y.preventDefault(),i.onclick=()=>void Qe(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var be=0;function ke(){be++,F.clear(),ye(),D?.remove(),re.remove()}async function U(){let o=++be,t=J,n=await _({type:"restore",url:location.href});if(z()!==t||o!==be||n.error)return;let e=n.data,i=Q?.some(y=>!e?.links.includes(y));if(!e){ke(),Q&&K();return}F.clear(),D?.remove();let l=_e();for(let y of e.marks){let f=l(y);f&&F.set(f,{...y,quote:f.toString().trim()})}ye(),e.settings.everywhere||e.settings.site?re.remove():(ee(),re.show(e,e.settings.place)),i&&(xe?We():K())}function ge(){z()!==J&&(J=z(),K(),ke(),U())}if(location.origin==="http://localhost:3000"){let o=()=>void _({type:"sync",url:location.href});o(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&o()});let t=n=>{if(!n.isTrusted||n.button>1||!(n.target instanceof Element))return;let e=n.target.closest("a[data-knotion-original]");e&&_({type:"original",url:e.href})};document.addEventListener("click",t,!0),document.addEventListener("auxclick",t,!0)}else{chrome.runtime.onMessage.addListener((t,n)=>{n.id!==chrome.runtime.id||t.type!=="synced"||(t.switched&&(L&&B(`Your ${A} account changed.`),K(),ke()),ge(),U())}),window.addEventListener("focus",()=>{L||U()}),document.addEventListener("mouseup",t=>{ge(),De(t)}),document.addEventListener("keyup",t=>{t.key==="Escape"&&K(),t.key==="Shift"&&!L&&De(t)});for(let t of["keydown","keyup","keypress","beforeinput","input"])V.addEventListener(t,n=>{t==="keydown"&&n.key==="Escape"&&qe(),n.stopPropagation()});document.addEventListener("mousedown",t=>{t.target!==j&&Z?.remove()}),window.addEventListener("scroll",()=>{Z?.remove(),D?.remove()},!0);let o;document.addEventListener("click",t=>{if(!t.isTrusted||!F.size||L||t.target===j||!window.getSelection()?.isCollapsed||t.defaultPrevented||t.target instanceof Element&&t.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let n=[...F].filter(([e])=>Oe(e,t)).map(([,e])=>e);n.length&&we(n)}),document.addEventListener("mousemove",t=>{if(!(!F.size||L)){for(let[n,e]of F)if(Oe(n,t)){if(o===n&&D?.isConnected)return;o=n,D?.remove(),ee(),D=r("div",V,void 0,"tooltip");let i=(e.author.name??"Reader")+" \xB7 Click to discuss";r("strong",D,i),e.text&&r("p",D,e.text),Ye(D,t.clientX+10,t.clientY+18);return}D?.remove()}}),window.navigation.addEventListener("currententrychange",ge),U()}})();
