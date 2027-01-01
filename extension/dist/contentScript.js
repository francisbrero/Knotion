"use strict";(()=>{var H="HighlightClub";var je=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function Fe(o){let e=(o.split("=")[0]??"").toLowerCase();return e.startsWith("utm_")||je.has(e)}var Ee=o=>o.split("&").filter(e=>e&&!Fe(e)).join("&");function Re(o){let e=new URL(o);e.search=Ee(e.search.slice(1));let[n="",...t]=e.hash.split("?"),i=Ee(t.join("?")),a=/^#!|\//.test(n)||i;return e.hash=a?n+(i&&"?"+i):"",e.href}async function I(o){try{let e=await chrome.runtime.sendMessage(o);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:`This link changed. Reopen ${H} to check who can see it.`};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:`Couldn\u2019t reach ${H}. Check your connection and try again.`}}var ae=(o,e)=>o+" "+e+(o===1?"":"s"),le="http://localhost:3000/dashboard";function te({id:o,focus:e}){return le+"/"+encodeURIComponent(o)+(e?"?focus="+encodeURIComponent(e):"")}function Le(o,e,n){o.replaceChildren(new Option("No collection",""));for(let t of e){let i=t.name+(t.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,t.id))}o.onchange=()=>{let t=e.find(i=>i.id===o.value);n.textContent=t?.shared?"Shared with "+t.name:"Only you"},o.onchange()}var P=8,ne=4,Be=8,Ve=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(o=>"[role="+o+"]")].join(),Ge="iframe,embed,object,video",Te=o=>o.width>innerWidth/2&&o.height>innerHeight/2;function Me(o){let e=o.getRootNode();return o.parentElement??(e instanceof ShadowRoot?e.host:null)}function Je(o){if(getComputedStyle(o).cursor!=="pointer")return!1;let e=o;for(let n=Me(o);n&&getComputedStyle(n).cursor==="pointer";n=Me(n))e=n;return!e.contains(document.body)&&!Te(e.getBoundingClientRect())}function Ae(o,e,n,t=[]){for(let i of o.querySelectorAll("*")){if(i===n)continue;let a=i instanceof HTMLElement&&chrome.dom.openOrClosedShadowRoot(i);a&&Ae(a,e,n,t);let w=i.matches(Ge),c=[...i.getClientRects()].filter(l=>l.width>0&&l.height>0&&l.bottom>0&&l.top<innerHeight&&(l.left<e||l.right>document.documentElement.clientWidth-e)&&(w||!Te(l)));!c.length||getComputedStyle(i).pointerEvents==="none"||!i.matches(Ve)&&!Je(i)||i.checkVisibility({checkVisibilityCSS:!0})&&t.push(...c)}return t}function He(o,e,n){let t=document.createElement("button"),i=document.createElement("img");i.alt="";let a=document.createElement("span"),w=document.createElement("b");t.append(i,a,w),t.className="marker",t.type="button",t.title="Drag or use the arrow keys to move";let c={right:!0,top:.5},l,x,b=!1,v=()=>Math.max(1,innerHeight-t.offsetHeight-2*P),R=r=>r?document.documentElement.clientWidth-t.offsetWidth-P:P;function g(){let r=t.offsetWidth,u=t.offsetHeight,d=Ae(document,P+r+ne,o),k=(A,X)=>{let G=R(A);return!d.some(O=>O.left<G+r+ne&&O.right>G-ne&&O.top<X+u+ne&&O.bottom>X-ne)};return(A,X,G=[1,-1])=>{for(let O=0;O<=innerHeight;O+=Be)for(let se of G){let B=X+se*O;if(B>=P&&B<=P+v()&&k(A,B))return{right:A,y:B}}}}function p(r){l=r,t.style.visibility=r?"visible":"hidden",r&&(t.style.left=r.right?"auto":P+"px",t.style.right=r.right?P+"px":"auto",t.style.top=r.y+"px")}function S(r=!0){if(t.parentNode&&n.mount(),!t.isConnected||x&&b)return;let u=g(),d=r&&l&&u(l.right,l.y,[0]),k=P+c.top*v();p(d||u(c.right,k)||u(!c.right,k))}function E(r){c={right:r.right,top:(r.y-P)/v()},n.move(c)}let m,L=r=>()=>{m??=window.setTimeout(()=>{m=void 0,document.visibilityState==="visible"&&S()},r)},T=L(150),y=new MutationObserver(L(1e3)),N;function Y(){y.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),N=window.setInterval(T,2500),window.addEventListener("scroll",T,{capture:!0,passive:!0}),window.addEventListener("resize",T)}function z(){y.disconnect(),window.removeEventListener("scroll",T,{capture:!0}),window.removeEventListener("resize",T),window.clearInterval(N),window.clearTimeout(m),m=void 0,x=void 0,l=void 0,t.remove()}return t.onpointerdown=r=>{r.button===0&&(b=!1,x={x:r.clientX,y:r.clientY},t.setPointerCapture(r.pointerId))},t.onpointermove=r=>{x&&(Math.hypot(r.clientX-x.x,r.clientY-x.y)>4&&(b=!0),b&&(t.style.right="auto",t.style.left=r.clientX-t.offsetWidth/2+"px",t.style.top=r.clientY-t.offsetHeight/2+"px"))},t.onpointerup=r=>{if(x=void 0,!b)return;let u=r.clientY-t.offsetHeight/2;E({right:r.clientX>innerWidth/2,y:Math.min(P+v(),Math.max(P,u))}),S(!1)},t.onpointercancel=()=>{x=void 0,b=!1,S(!1)},t.onclick=()=>{b?b=!1:n.open()},t.onkeydown=r=>{if(b=!1,!l||!r.key.startsWith("Arrow")||r.altKey||r.ctrlKey||r.metaKey||r.shiftKey)return;let u=g(),d;r.key==="ArrowUp"?d=u(l.right,l.y-24,[-1]):r.key==="ArrowDown"?d=u(l.right,l.y+24,[1]):r.key==="ArrowLeft"?d=u(!1,l.y):d=u(!0,l.y),r.preventDefault(),d&&(p(d),E(d))},{remove:z,focus:()=>t.focus({preventScroll:!0}),show({comments:r,unread:u},d){let k=!d||d.right===c.right&&d.top===c.top;d&&(c=d),a.textContent=String(r),w.textContent=u>99?"99+":String(u),w.hidden=!u,t.setAttribute("aria-label",ae(r,"comment")+(u?`, ${u} unread`:"")+". Open discussions on this page"),t.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),e.prepend(t),Y()),S(k)}}}function Ie(o){let e=[];for(let n=o;n&&n!==document;n=n.parentNode){let t=1;for(let a=n.previousSibling;a;a=a.previousSibling)a.nodeName===n.nodeName&&t++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();e.unshift(i+"["+t+"]")}return"/"+e.join("/")}function _e(o){return{startContainer:Ie(o.startContainer),startOffset:o.startOffset,endContainer:Ie(o.endContainer),endOffset:o.endOffset}}function Pe(o){let e=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Qe(o,e){try{let n=JSON.parse(o),t=Pe(n.startContainer),i=Pe(n.endContainer);if(!t||!i)return;let a=document.createRange();if(a.setStart(t,n.startOffset),a.setEnd(i,n.endOffset),!a.collapsed&&(!e||a.toString().trim()===e))return a}catch{}}function Ze(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],n="";for(;o.nextNode();){let t=o.currentNode;if(t.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){n+="\0";continue}t.nodeValue&&(e.push({node:t,offset:n.length}),n+=t.nodeValue)}return{text:n,nodes:e}}function Ne(){let o;return({rangeSelector:e,quote:n,rangeStart:t,rangeEnd:i})=>{if(e){let p=Qe(e,n);if(p)return p}if(!n||!document.body)return;o??=Ze();let{text:a,nodes:w}=o,c=a.indexOf(n);if(c<0||a.lastIndexOf(n)!==c)return;let l=!e&&t!=null&&i!=null&&t>=0&&t<i&&i<=n.length,x=c+(l?t:0),b=c+(l?i:n.length),v=w.findLast(p=>p.offset<=x),R=w.findLast(p=>p.offset<b);if(!v||!R)return;let g=document.createRange();return g.setStart(v.node,x-v.offset),g.setEnd(R.node,b-R.offset),g}}var Oe=`:host {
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
`;var j=document.createElement("div"),F=j.attachShadow({mode:"closed"}),Ke=new CSSStyleSheet;Ke.replaceSync(Oe);F.adoptedStyleSheets=[Ke];j.style.setProperty("all","initial","important");j.style.setProperty("display","contents","important");var U=new Map,q=()=>Re(location.href),J=q(),oe,de=!1,ve,Q,M,We,ie,D,De=!1;function s(o,e,n,t){let i=document.createElement(o);return t&&(i.className=t),n&&(i.textContent=n),e.appendChild(i),i}function Z(){if(j.isConnected||document.documentElement.appendChild(j),!De){De=!0;for(let[o,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+e+".woff2"),t=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(t),t.load().catch(()=>{})}}}function ce(o,e,n,t){let i=s("a",o,e,t);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function V(o,e){Z(),F.querySelector(".toast")?.remove();let n=s("div",F,o,"toast");n.setAttribute("role","status"),e&&ce(n,`View in ${H} \u2197`,e),setTimeout(()=>n.remove(),5e3)}function we(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...U.keys()))}var re=He(j,F,{mount:Z,open:()=>{let o=M?.querySelectorAll("textarea")??[];ve?.size||[...o].some(e=>e.value.trim())?V("Send your draft or close it first."):nt()},move:o=>void I({type:"marker",url:location.href,place:o})});function _(){window.clearInterval(We),ie=void 0,oe=void 0,ve=void 0,de=!1,M?.remove(),M=void 0,Q?.remove(),Q=void 0,D?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function Ye(){let o=de;_(),o&&re.focus()}function ke(o){_(),Z();let e=s("aside",F,"","panel");M=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",o);let n=s("header",e),t=s("div",n,"","brand"),i=s("img",t);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),t.append(H);let a=s("button",n,"\xD7","close");return a.setAttribute("aria-label","Close"),a.onclick=Ye,e}function xe(o,e,n,t){let i=s("label",o),a=s("input",i);return a.name="destination",a.type="radio",a.checked=n,a.onchange=()=>{a.checked&&t()},s("span",i,e),a}async function tt(o){let e=o,n=J,t=ke(`Save a highlight to ${H}`),i=s("form",t);s("h2",i,"Highlight");let a=s("blockquote",i);s("p",i,"Select a different phrase on the page to change the highlight.");let w=s("label",i,"Add a note"),c=s("textarea",w);c.maxLength=1e4,c.rows=2,c.placeholder="What stood out?";let l=s("fieldset",i);s("legend",l,"Save to"),l.hidden=!0;let x=s("label",i,"Collection"),b=s("select",x);x.hidden=!0;let v=s("p",i);v.setAttribute("role","alert"),v.hidden=!0;let R=s("footer",i),g=s("small",R,"Checking your library\u2026"),p=s("button",R,"Save highlight");p.disabled=!0;let S=!1,E,m=r=>{v.hidden=!1,v.textContent=r};ie=r=>{if(S)return;e=r,a.textContent=r.toString().trim();let u=r.getBoundingClientRect();t.classList.toggle("left",u.left+u.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(r))},ie(e),window.getSelection()?.removeAllRanges(),c.focus({preventScroll:!0});function L(){g.textContent="Sign in, then reopen the highlight.",p.hidden=!0,ce(R,"Sign in \u2197",le,"action")}let T=await I({type:"prepare",url:location.href});if(M!==t)return;if(T.login)return L();if(T.error){g.textContent="",m(T.error);return}let{personal:y,discussions:N,choices:Y}=T.data;(y||N.length)&&W(),y||Le(b,Y,g);let z=r=>{E=r,x.hidden=!!E,E?g.textContent=E.audience:b.dispatchEvent(new Event("change"))};if(N.length){l.hidden=!1,xe(l,"My library",!0,()=>z(y));for(let r of N){let u=xe(l,"Shared by "+(r.owner??"a reader")+(r.canComment?"":" \xB7 View only"),!1,()=>z(r));u.disabled=!r.canComment}}z(y),p.disabled=!1,i.onsubmit=async r=>{if(r.preventDefault(),S)return;if(q()!==n||e.toString().trim()!==a.textContent){m("This page changed. Select the passage again.");return}S=c.disabled=b.disabled=l.disabled=p.disabled=!0,v.hidden=!0,p.textContent="Saving\u2026";let u=c.value.trim(),d=_e(e),k=await I({type:"highlight",url:location.href,title:document.title,quote:a.textContent,text:u,range:d,collectionId:!E&&b.value?b.value:null,linkId:E?.id,shared:E?.shared??!!Y.find(A=>A.id===b.value)?.shared});if(S=c.disabled=b.disabled=l.disabled=p.disabled=!1,p.textContent="Save highlight",k.login)return L();if(k.error)return m(k.error);M===t&&_(),q()===n&&(U.set(e,{text:u,quote:a.textContent,id:k.data.focus,linkId:k.data.id,author:k.data.author,owner:E&&E!==y?E.owner??"a reader":null}),we(),V("Highlight saved",te(k.data)),W())}}async function nt(){let o=J,e=ke("Discussions on this page");de=!0;let n=s("div",e,"","discussions"),t=s("h2",n,"Discussions on this page");t.tabIndex=-1,t.focus({preventScroll:!0});let i=s("p",n,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let a=s("div",n),w=s("footer",n,"","hide-marker");for(let[v,R]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])s("button",w,v,"quiet").onclick=async()=>{let g=await I({type:"marker",url:location.href,hide:R});if(g.error)return V(g.error);re.remove(),M===e&&_(),V("Marker hidden. Use the toolbar button to show it again.")};let c,l=[],x=0,b=async v=>{let R=++x;l.some(m=>!v.includes(m))&&(l=[],c=void 0,a.replaceChildren(),i.hidden=!1,i.textContent="Loading discussions\u2026");let g=await I({type:"discussions",url:location.href});if(M!==e||o!==q()||R!==x)return;if(g.login||g.error){c===void 0&&(i.textContent=g.error??`Sign in to ${H} to view discussions.`);return}let p=JSON.stringify(g.data);if(p===c)return;c=p;let S=g.data;l=S.map(m=>m.linkId),i.hidden=S.length>0,i.textContent="No discussions yet. Select a passage on the page to start one.";let E=a.contains(F.activeElement);a.replaceChildren();for(let m of S){let L=s("button",a,"","thread-item"),T=m.author.name??"Reader";m.note?s("span",L,m.text||"Page note"):s("q",L,m.quote??"Saved selection"),s("small",L,[m.note?"Page note by "+T:T,m.owner&&"Shared by "+m.owner,ae(m.comments,"comment")].filter(Boolean).join(" \xB7 ")),m.unread&&s("b",L,m.unread+" unread"),L.onclick=()=>{ue([m]),de=!0}}E&&t.focus({preventScroll:!0})};oe=v=>void b(v),await b([])}async function ue(o,e=0,n=new Map){let t=o[e];if(!t)return;let i=J,a=t.note?"page note":"highlight",w=t.note?"Page note":"Highlight discussion",c=ke(w);oe=f=>{let h=o.filter(C=>f.includes(C.linkId));if(h.length!==o.length){for(let C of o)h.includes(C)||n.delete(C.id);h.length?ue(h,Math.max(0,h.indexOf(t)),n):_()}},ve=n;let l=s("form",c),x={linkId:t.linkId,focus:t.id},b=new Set;if(s("h2",l,w),o.length>1){let f=s("fieldset",l);s("legend",f,"Overlapping highlights ("+o.length+")"),o.forEach((h,C)=>xe(f,(h.owner?"Shared by "+h.owner:"My library")+" \xB7 "+(h.text||h.quote||"Highlight").slice(0,60),C===e,()=>void ue(o,C,n)))}t.note||s("blockquote",l,t.quote??"Saved selection");let v=ce(l,`Open discussion in ${H} \u2197`,te({id:t.linkId,focus:t.id})),R=l.querySelector("input:checked");R?R.focus():v.focus({preventScroll:!0});let g=s("p",l,"Loading discussion\u2026","thread-status");g.setAttribute("role","status");let p=s("div",l,"","thread");p.setAttribute("role","log");let S=s("div",l,"","reply-target");S.hidden=!0;let E=s("span",S),m=s("button",S,"\xD7","close");m.type="button",m.setAttribute("aria-label","Reply to the "+a+" instead");let L=s("label",l),T=s("span",L,"Reply to this "+a),y=s("textarea",L);y.maxLength=1e4,y.rows=2,y.placeholder="Write a reply\u2026",y.value=n.get(t.id)?.text??"";let N=s("label",l,"","review"),Y=s("input",N);Y.type="checkbox",N.append(" This article is now shared. Allow invited readers to see this draft.");let z=s("footer",l),r=s("small",z),u=s("button",z,"Send reply");u.disabled=L.hidden=z.hidden=N.hidden=!0;let d,k=n.get(t.id)?.parentId,A=!1,X=()=>{if(!d)return;let f=d.shared&&n.get(t.id)?.startedPrivate;f||(Y.checked=!1),N.hidden=!f||!d.canComment,L.hidden=z.hidden=!d.canComment&&!y.value,u.disabled=A||!d.canComment||!y.value.trim()||!!f&&!Y.checked,r.textContent=d.canComment?d.audience:"You have view-only access."};Y.onchange=X;let G=()=>{d&&(y.value?n.set(t.id,{text:y.value,parentId:k,startedPrivate:!d.shared||!!n.get(t.id)?.startedPrivate}):n.delete(t.id),X())};y.oninput=G;function O(){let f=d?.comments.find(h=>h.id===k);S.hidden=!f,T.textContent=f?"Your reply":"Reply to this "+a,E.textContent=f?"Replying to "+(f.name??"Reader")+" \xB7 "+f.text:""}function se(f){A||(k=f,O(),G(),y.focus())}m.onclick=()=>se(),y.onkeydown=f=>{f.key==="Enter"&&(f.metaKey||f.ctrlKey)&&(f.preventDefault(),l.requestSubmit())};let B=!1;async function pe(){if(B||A||i!==q())return;B=!0;let f=await I({type:"thread",url:location.href,...x});if(B=!1,M!==c||i!==q()||A)return;if(f.login||f.changed){V(f.error??`Sign in to ${H} to view this discussion.`,le),await W(),M===c&&_();return}if(f.error){g.hidden=!1,g.textContent=f.error;return}let h=f.data;p.classList.toggle("can-reply",h.canComment&&h.shared);let C=d?.comments??[],$=C.every((ee,he)=>ee.id===h.comments[he]?.id);if(!$||C.length!==h.comments.length){let ee=!d||p.scrollHeight-p.clientHeight-p.scrollTop<12;$||p.replaceChildren();let he=new Map(h.comments.map(K=>[K.id,K]));for(let K of h.comments.slice($?C.length:0)){let ge=s("div",p,"","byline"),Se=K.name??"Reader",Ue=ce(ge,Se+" \u2197",te({id:x.linkId,focus:K.id}));Ue.title=`Open this comment in ${H}`;let Ce=K.parentId&&K.parentId!==x.focus&&he.get(K.parentId);Ce&&s("span",ge,"to "+(Ce.name??"Reader"));let me=s("button",ge,"Reply");me.type="button",me.setAttribute("aria-label","Reply to "+Se),me.onclick=()=>se(K.id),s("p",p,K.text)}ee&&(p.scrollTop=p.scrollHeight)}d=h,O(),g.hidden=h.canComment||!!y.value,g.textContent="You have view-only access.",X(),$e(h)}async function $e(f){if(document.visibilityState!=="visible")return;let h=f.unread.filter($=>!b.has($));for(let $ of[x.focus,...f.comments.map(ee=>ee.id)])b.add($);if(!h.length)return;if((await I({type:"read",url:location.href,commentIds:h})).data)W();else for(let $ of h)b.delete($)}We=window.setInterval(()=>{document.visibilityState==="visible"&&pe()},15e3),await pe(),l.onsubmit=async f=>{if(f.preventDefault(),u.disabled||!d||i!==q())return;A=u.disabled=y.disabled=!0;let h=l.querySelector("fieldset");h&&(h.disabled=!0),u.textContent="Sending\u2026";let C=await I({type:"reply",text:y.value.trim(),parentId:k,shared:d.shared,url:location.href,...x});if(!(M!==c||i!==q())){if(C.login||C.error){g.hidden=!1,g.textContent=C.error??`Sign in to ${H} to reply.`,A=y.disabled=!1,h&&(h.disabled=!1),u.textContent="Send reply",X(),C.changed&&pe();return}_(),V("Reply sent",te(C.data)),W()}}}function qe(o,e){return Array.from(o.getClientRects()).some(n=>e.clientX>=n.left&&e.clientX<=n.right&&e.clientY>=n.top&&e.clientY<=n.bottom)}function Xe(o,e,n){let t=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(e,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,t)+"px"}function ze(o){if(!o.isTrusted||o.target===j)return;Q?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=e.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){V("Choose a passage shorter than 20,000 characters.");return}if(ie)return ie(n);let t=n.getBoundingClientRect();Z();let i=s("button",F,"Highlight","tool");Q=i;let a=o instanceof MouseEvent?o.clientX:t.left;Xe(i,a-i.offsetWidth/2,t.top>54?t.top-48:t.bottom+8),i.onmousedown=w=>w.preventDefault(),i.onclick=()=>void tt(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var ye=0;function fe(){ye++,U.clear(),we(),D?.remove(),re.remove()}async function W(){let o=++ye,e=J,n=await I({type:"restore",url:location.href});if(q()!==e||o!==ye||n.error)return;let t=n.data;if(!t){fe(),oe&&_();return}U.clear(),D?.remove();let i=Ne();for(let a of t.marks){let w=i(a);w&&U.set(w,{...a,quote:w.toString().trim()})}we(),t.settings.everywhere||t.settings.site?re.remove():(Z(),re.show(t,t.settings.place)),oe?.(t.links)}function be(){q()!==J&&(J=q(),_(),fe(),W())}if(location.origin==="http://localhost:3000"){let o=()=>void I({type:"sync",url:location.href});o(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&o()});let e=n=>{if(!n.isTrusted||n.button>1||!(n.target instanceof Element))return;let t=n.target.closest("a[data-knotion-original]");t&&I({type:"original",url:t.href})};document.addEventListener("click",e,!0),document.addEventListener("auxclick",e,!0)}else{chrome.runtime.onMessage.addListener((e,n)=>{n.id!==chrome.runtime.id||e.type!=="synced"||(e.switched&&(M&&V(`Your ${H} account changed.`),_(),fe()),be(),W())}),window.addEventListener("pagehide",()=>{_(),fe()}),window.addEventListener("pageshow",e=>{e.persisted&&W()}),window.addEventListener("focus",()=>{M||W()}),document.addEventListener("mouseup",e=>{be(),ze(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&_(),e.key==="Shift"&&!M&&ze(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])F.addEventListener(e,n=>{e==="keydown"&&n.key==="Escape"&&Ye(),n.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==j&&Q?.remove()}),window.addEventListener("scroll",()=>{Q?.remove(),D?.remove()},!0);let o;document.addEventListener("click",e=>{if(!e.isTrusted||!U.size||M||e.target===j||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let n=[...U].filter(([t])=>qe(t,e)).map(([,t])=>t);n.length&&ue(n)}),document.addEventListener("mousemove",e=>{if(!(!U.size||M)){for(let[n,t]of U)if(qe(n,e)){if(o===n&&D?.isConnected)return;o=n,D?.remove(),Z(),D=s("div",F,void 0,"tooltip");let i=(t.author.name??"Reader")+" \xB7 Click to discuss";s("strong",D,i),t.text&&s("p",D,t.text),Xe(D,e.clientX+10,e.clientY+18);return}D?.remove()}}),window.navigation.addEventListener("currententrychange",be),W()}})();
