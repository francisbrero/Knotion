"use strict";(()=>{var O="HighlightClub";var ot=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function it(n){let e=(n.split("=")[0]??"").toLowerCase();return e.startsWith("utm_")||ot.has(e)}var _e=n=>n.split("&").filter(e=>e&&!it(e)).join("&");function Ne(n){let e=new URL(n);e.search=_e(e.search.slice(1));let[o="",...t]=e.hash.split("?"),i=_e(t.join("?")),d=/^#!|\//.test(o)||i;return e.hash=d?o+(i&&"?"+i):"",e.href}async function q(n){try{let e=await chrome.runtime.sendMessage(n);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:`This link changed. Reopen ${O} to check who can see it.`};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:`Couldn\u2019t reach ${O}. Check your connection and try again.`}}var fe=(n,e)=>n+" "+e+(n===1?"":"s"),he="http://localhost:3000/dashboard";function de({id:n,focus:e}){return he+"/"+encodeURIComponent(n)+(e?"?focus="+encodeURIComponent(e):"")}function Oe(n,e,o){n.replaceChildren(new Option("No collection",""));for(let t of e){let i=t.name+(t.shared?" \xB7 Shared":" \xB7 Private");n.add(new Option(i,t.id))}n.onchange=()=>{let t=e.find(i=>i.id===n.value);o.textContent=t?.shared?"Shared with "+t.name:"Only you"},n.onchange()}var z=8,ce=4,rt=8,st=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(n=>"[role="+n+"]")].join(),at="iframe,embed,object,video",Pe=n=>n.width>innerWidth/2&&n.height>innerHeight/2;function De(n){let e=n.getRootNode();return n.parentElement??(e instanceof ShadowRoot?e.host:null)}function dt(n){if(getComputedStyle(n).cursor!=="pointer")return!1;let e=n;for(let o=De(n);o&&getComputedStyle(o).cursor==="pointer";o=De(o))e=o;return!e.contains(document.body)&&!Pe(e.getBoundingClientRect())}function qe(n,e,o,t=[]){for(let i of n.querySelectorAll("*")){if(i===o)continue;let d=i instanceof HTMLElement&&chrome.dom.openOrClosedShadowRoot(i);d&&qe(d,e,o,t);let l=i.matches(at),h=[...i.getClientRects()].filter(u=>u.width>0&&u.height>0&&u.bottom>0&&u.top<innerHeight&&(u.left<e||u.right>document.documentElement.clientWidth-e)&&(l||!Pe(u)));!h.length||getComputedStyle(i).pointerEvents==="none"||!i.matches(st)&&!dt(i)||i.checkVisibility({checkVisibilityCSS:!0})&&t.push(...h)}return t}function ze(n,e,o){let t=document.createElement("button"),i=document.createElement("img");i.alt="";let d=document.createElement("span"),l=document.createElement("b");t.append(i,d,l),t.className="marker",t.type="button",t.title="Drag or use the arrow keys to move";let h={right:!0,top:.5},u,k,g=!1,m=()=>Math.max(1,innerHeight-t.offsetHeight-2*z),C=s=>s?document.documentElement.clientWidth-t.offsetWidth-z:z;function E(){let s=t.offsetWidth,a=t.offsetHeight,x=qe(document,z+s+ce,n),T=(A,X)=>{let N=C(A);return!x.some(p=>p.left<N+s+ce&&p.right>N-ce&&p.top<X+a+ce&&p.bottom>X-ce)};return(A,X,N=[1,-1])=>{for(let p=0;p<=innerHeight;p+=rt)for(let te of N){let y=X+te*p;if(y>=z&&y<=z+m()&&T(A,y))return{right:A,y}}}}function w(s){u=s,t.style.visibility=s?"visible":"hidden",s&&(t.style.left=s.right?"auto":z+"px",t.style.right=s.right?z+"px":"auto",t.style.top=s.y+"px")}function L(s=!0){if(t.parentNode&&o.mount(),!t.isConnected||k&&g)return;let a=E(),x=s&&u&&a(u.right,u.y,[0]),T=z+h.top*m();w(x||a(h.right,T)||a(!h.right,T))}function D(s){h={right:s.right,top:(s.y-z)/m()},o.move(h)}let b,S=s=>()=>{b??=window.setTimeout(()=>{b=void 0,document.visibilityState==="visible"&&L()},s)},v=S(150),_=new MutationObserver(S(1e3)),V;function U(){_.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),V=window.setInterval(v,2500),window.addEventListener("scroll",v,{capture:!0,passive:!0}),window.addEventListener("resize",v)}function K(){_.disconnect(),window.removeEventListener("scroll",v,{capture:!0}),window.removeEventListener("resize",v),window.clearInterval(V),window.clearTimeout(b),b=void 0,k=void 0,u=void 0,t.remove()}return t.onpointerdown=s=>{s.button===0&&(g=!1,k={x:s.clientX,y:s.clientY},t.setPointerCapture(s.pointerId))},t.onpointermove=s=>{k&&(Math.hypot(s.clientX-k.x,s.clientY-k.y)>4&&(g=!0),g&&(t.style.right="auto",t.style.left=s.clientX-t.offsetWidth/2+"px",t.style.top=s.clientY-t.offsetHeight/2+"px"))},t.onpointerup=s=>{if(k=void 0,!g)return;let a=s.clientY-t.offsetHeight/2;D({right:s.clientX>innerWidth/2,y:Math.min(z+m(),Math.max(z,a))}),L(!1)},t.onpointercancel=()=>{k=void 0,g=!1,L(!1)},t.onclick=()=>{g?g=!1:o.open()},t.onkeydown=s=>{if(g=!1,!u||!s.key.startsWith("Arrow")||s.altKey||s.ctrlKey||s.metaKey||s.shiftKey)return;let a=E(),x;s.key==="ArrowUp"?x=a(u.right,u.y-24,[-1]):s.key==="ArrowDown"?x=a(u.right,u.y+24,[1]):s.key==="ArrowLeft"?x=a(!1,u.y):x=a(!0,u.y),s.preventDefault(),x&&(w(x),D(x))},{remove:K,focus:()=>t.focus({preventScroll:!0}),show({comments:s,unread:a},x){let T=!x||x.right===h.right&&x.top===h.top;x&&(h=x),d.textContent=String(s),l.textContent=a>99?"99+":String(a),l.hidden=!a,t.setAttribute("aria-label",fe(s,"comment")+(a?`, ${a} unread`:"")+". Open discussions on this page"),t.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),e.prepend(t),U()),L(T)}}}function Ke(n){let e=[];for(let o=n;o&&o!==document;o=o.parentNode){let t=1;for(let d=o.previousSibling;d;d=d.previousSibling)d.nodeName===o.nodeName&&t++;let i=o.nodeType===Node.TEXT_NODE?"text()":o.nodeName.toLowerCase();e.unshift(i+"["+t+"]")}return"/"+e.join("/")}function $e(n){return{startContainer:Ke(n.startContainer),startOffset:n.startOffset,endContainer:Ke(n.endContainer),endOffset:n.endOffset}}function We(n){let e=n.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function ct(n,e){try{let o=JSON.parse(n),t=We(o.startContainer),i=We(o.endContainer);if(!t||!i)return;let d=document.createRange();if(d.setStart(t,o.startOffset),d.setEnd(i,o.endOffset),!d.collapsed&&(!e||d.toString().trim()===e))return d}catch{}}function lt(){let n=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],o="";for(;n.nextNode();){let t=n.currentNode;if(t.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){o+="\0";continue}t.nodeValue&&(e.push({node:t,offset:o.length}),o+=t.nodeValue)}return{text:o,nodes:e}}function Ye(){let n;return({rangeSelector:e,quote:o,rangeStart:t,rangeEnd:i})=>{if(e){let w=ct(e,o);if(w)return w}if(!o||!document.body)return;n??=lt();let{text:d,nodes:l}=n,h=d.indexOf(o);if(h<0||d.lastIndexOf(o)!==h)return;let u=!e&&t!=null&&i!=null&&t>=0&&t<i&&i<=o.length,k=h+(u?t:0),g=h+(u?i:o.length),m=l.findLast(w=>w.offset<=k),C=l.findLast(w=>w.offset<g);if(!m||!C)return;let E=document.createRange();return E.setStart(m.node,k-m.offset),E.setEnd(C.node,g-C.offset),E}}var Ue=`:host {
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
textarea,
input[type="email"] {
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
.start {
  margin-top: 14px;
}
label small {
  display: block;
  margin-top: 5px;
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
  select,
  input[type="email"] {
    font-size: 16px;
  }
}
`;var Q=document.createElement("div"),Z=Q.attachShadow({mode:"closed"}),Ve=new CSSStyleSheet;Ve.replaceSync(Ue);Z.adoptedStyleSheets=[Ve];Q.style.setProperty("all","initial","important");Q.style.setProperty("display","contents","important");var Be="Who can read this changed. Send it to the readers shown below.",J=new Map,$=()=>Ne(location.href),ie=$(),ue,le=!1,Re,Le,re,I,Ge,me,W,Xe=!1;function r(n,e,o,t){let i=document.createElement(n);return t&&(i.className=t),o&&(i.textContent=o),e.appendChild(i),i}function se(){if(Q.isConnected||document.documentElement.appendChild(Q),!Xe){Xe=!0;for(let[n,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let o=chrome.runtime.getURL("fonts/"+e+".woff2"),t=new FontFace(n,"url("+o+")",{weight:"200 800"});document.fonts.add(t),t.load().catch(()=>{})}}}function be(n,e,o,t){let i=r("a",n,e,t);return i.href=o,i.target="_blank",i.rel="noreferrer noopener",i}function ee(n,e){se(),Z.querySelector(".toast")?.remove();let o=r("div",Z,n,"toast");o.setAttribute("role","status"),e&&be(o,`View in ${O} \u2197`,e),setTimeout(()=>o.remove(),5e3)}function Me(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...J.keys()))}var pe=ze(Q,Z,{mount:se,open:()=>{Je()||Ze()},move:n=>void q({type:"marker",url:location.href,place:n})});function Je(){let n=I?.querySelectorAll("textarea")??[],e=!!Re?.size||!!Le?.()||[...n].some(o=>o.value.trim());return e&&ee("Send your draft or close it first."),e}function Y(){window.clearInterval(Ge),me=void 0,ue=void 0,Re=void 0,Le=void 0,le=!1,I?.remove(),I=void 0,re?.remove(),re=void 0,W?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function Qe(){let n=le;Y(),n&&pe.focus()}function Te(n){Y(),se();let e=r("aside",Z,"","panel");I=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",n);let o=r("header",e),t=r("div",o,"","brand"),i=r("img",t);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),t.append(O);let d=r("button",o,"\xD7","close");return d.setAttribute("aria-label","Close"),d.onclick=Qe,e}function Ce(n,e,o,t){let i=r("label",n),d=r("input",i);return d.name="destination",d.type="radio",d.checked=o,d.onchange=()=>{d.checked&&t()},r("span",i,e),d}async function Ae(n){let e=n,o=ie,t=n?"Highlight":"Discuss this page",i=n?"Save highlight":"Send comment",d=Te(n?`Save a highlight to ${O}`:t),l=r("form",d);r("h2",l,t);let h=r("blockquote",l),u=r("p",l),k=r("button",l,"Remove passage","quiet");k.type="button";let g=r("label",l,n?"Add a note":"Comment"),m=r("textarea",g);m.maxLength=1e4,m.rows=2,m.placeholder=n?"What stood out?":"What do you think of this page?";let C=r("fieldset",l),E=r("legend",C,"Save to");C.hidden=!0;let w=r("label",l,"Collection"),L=r("select",w);w.hidden=!0;let D=r("label",l,"Invite someone by email"),b=r("input",D);b.type="email",b.maxLength=254,b.placeholder="Optional",r("small",D,"Once they accept, they can read and comment on everything here."),D.hidden=!0;let S=r("p",l);S.setAttribute("role","alert"),S.hidden=!0;let v=r("label",l,"","review"),_=r("input",v);_.type="checkbox",v.append(" "+Be),v.hidden=!0;let V=r("footer",l),U=r("small",V,"Checking your library\u2026"),K=r("button",V,i),s=!1,a,x,T=y=>{S.hidden=!1,S.textContent=y},A=()=>{h.hidden=!e,k.hidden=!e||!!n,u.textContent=e?`Select a different phrase on the page to change the ${n?"highlight":"passage"}.`:"To discuss one passage, select it on the page.",m.disabled=k.disabled=L.disabled=C.disabled=b.disabled=_.disabled=s,K.textContent=s?n?"Saving\u2026":"Sending\u2026":i,K.disabled=s||!x||!e&&!m.value.trim()||!v.hidden&&!_.checked},X=y=>{if(!s){if(e=y,h.textContent=y?.toString().trim()??"",y){let H=y.getBoundingClientRect();d.classList.toggle("left",H.left+H.width/2>window.innerWidth*.58)}"highlights"in CSS&&(y?CSS.highlights.set("knotion-selection",new Highlight(y)):CSS.highlights.delete("knotion-selection")),A()}};me=X,Le=()=>!n&&!!e||!!b.value.trim(),X(e),k.onclick=()=>{X(),m.focus({preventScroll:!0})},m.oninput=_.onchange=A,window.getSelection()?.removeAllRanges(),m.focus({preventScroll:!0});function N(){U.textContent="Sign in, then reopen this panel.",K.hidden=!0,be(V,"Sign in \u2197",he,"action")}let p=y=>{a=y,w.hidden=!!a,D.hidden=!!a&&!a.owned,a?U.textContent=a.audience:L.dispatchEvent(new Event("change")),_.checked=!1,A()};L.addEventListener("change",()=>{_.checked=!1,A()});async function te(){let y=await q({type:"prepare",url:location.href});if(I!==d)return;if(y.login)return N();if(y.error)return x||(U.textContent=""),T(y.error);let H=y.data.personal,P=y.data.discussions,B=L.value;x=y.data.choices,(H||P.length)&&F(),Oe(L,x,U),x.some(R=>R.id===B)&&(L.value=B);let M=P.find(R=>R.id===a?.id&&R.canComment);a&&!a.owned&&!M&&T("You can\u2019t comment on that reader\u2019s copy anymore. This draft will go to your library."),C.hidden=!P.length,C.replaceChildren(E),Ce(C,"My library",!M,()=>p(H));for(let R of P){let ae=Ce(C,"Shared by "+(R.owner??"a reader")+(R.canComment?"":" \xB7 View only"),R===M,()=>p(R));ae.disabled=!R.canComment}p(M??H)}await te(),l.onsubmit=async y=>{if(y.preventDefault(),K.disabled)return;if($()!==o||e&&e.toString().trim()!==h.textContent){T("This page changed. "+(n?"Select the passage again.":"Reopen this panel."));return}s=!0,S.hidden=!0,A();let H=m.value.trim(),P=a?void 0:x?.find(R=>R.id===L.value),B=D.hidden?"":b.value.trim(),M=await q({type:"comment",url:location.href,title:document.title,...e&&{quote:h.textContent,range:$e(e)},text:H,collection:P,linkId:a?.id,shared:a?.shared??!!P?.shared,audience:a?.audience,invitee:B});if(M.changed&&(await te(),v.hidden=!1,V.scrollIntoView({block:"nearest"})),s=!1,A(),M.login)return N();if(!M.changed){if(M.error)return T(M.error);if(I===d&&Y(),$()===o){e&&J.set(e,{text:H,quote:h.textContent,id:M.data.focus,linkId:M.data.id,author:M.data.author,owner:a&&!a.owned?a.owner??"a reader":null}),Me();let R=n?"Highlight saved":"Comment sent";ee(B?M.data.invited?`${R} and ${B} invited`:`${R}. Check in ${O} who is invited.`:R,de(M.data)),F()}}}}async function Ze(){let n=ie,e=Te("Discussions on this page");le=!0;let o=r("div",e,"","discussions"),t=r("h2",o,"Discussions on this page");t.tabIndex=-1,t.focus({preventScroll:!0}),r("button",o,"Discuss this page","start").onclick=()=>{Ae(),le=!0};let i=r("p",o,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let d=r("div",o),l=r("footer",o,"","hide-marker");l.hidden=!0;for(let[m,C]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])r("button",l,m,"quiet").onclick=async()=>{let E=await q({type:"marker",url:location.href,hide:C});if(E.error)return ee(E.error);pe.remove(),I===e&&Y(),ee("Marker hidden. Use the toolbar button to show it again.")};let h,u=[],k=0,g=async m=>{let C=++k;u.some(b=>!m.includes(b))&&(u=[],h=void 0,d.replaceChildren(),i.hidden=!1,i.textContent="Loading discussions\u2026");let E=await q({type:"discussions",url:location.href});if(I!==e||n!==$()||C!==k)return;if(l.hidden=!1,E.login||E.error){h===void 0&&(i.textContent=E.error??`Sign in to ${O} to view discussions.`);return}let w=JSON.stringify(E.data);if(w===h)return;h=w;let L=E.data;u=L.map(b=>b.linkId),i.hidden=L.length>0,i.textContent="No discussions yet. Start one about the page, or select a passage.";let D=d.contains(Z.activeElement);d.replaceChildren();for(let b of L){let S=r("button",d,"","thread-item"),v=b.author.name??"Reader";b.note?r("span",S,b.text||"Page note"):r("q",S,b.quote??"Saved selection"),r("small",S,[b.note?"Page note by "+v:v,b.owner&&"Shared by "+b.owner,fe(b.comments,"comment")].filter(Boolean).join(" \xB7 ")),b.unread&&r("b",S,b.unread+" unread"),S.onclick=()=>{xe([b]),le=!0}}D&&t.focus({preventScroll:!0})};ue=m=>void g(m),await g([])}async function xe(n,e=0,o=new Map){let t=n[e];if(!t)return;let i=ie,d=t.note?"page note":"highlight",l=t.note?"Page note":"Highlight discussion",h=Te(l),u=new Map,k=c=>{for(let f of n.filter(oe=>!c.includes(oe)))o.delete(f.id),u.get(f)?.remove();n=c,c.length?c.includes(t)?c.length===1?w.remove():L.textContent=E():xe(c,0,o):Y()};ue=c=>k(n.filter(f=>c.includes(f.linkId))),Re=o;let g=r("form",h),m={linkId:t.linkId,focus:t.id},C=new Set;r("h2",g,l);let E=()=>"Overlapping highlights ("+n.length+")",w=r("fieldset",g),L=r("legend",w,E());for(let c of n){let f=Ce(w,(c.owner?"Shared by "+c.owner:"My library")+" \xB7 "+(c.text||c.quote||"Highlight").slice(0,60),c===t,()=>void xe(n,n.indexOf(c),o));u.set(c,f.parentElement)}n.length===1&&w.remove(),t.note||r("blockquote",g,t.quote??"Saved selection");let D=be(g,`Open discussion in ${O} \u2197`,de({id:t.linkId,focus:t.id})),b=g.querySelector("input:checked");b?b.focus():D.focus({preventScroll:!0});let S=r("p",g,"Loading discussion\u2026","thread-status");S.setAttribute("role","status");let v=r("div",g,"","thread");v.setAttribute("role","log");let _=r("div",g,"","reply-target");_.hidden=!0;let V=r("span",_),U=r("button",_,"\xD7","close");U.type="button",U.setAttribute("aria-label","Reply to the "+d+" instead");let K=r("label",g),s=r("span",K,"Reply to this "+d),a=r("textarea",K);a.maxLength=1e4,a.rows=2,a.placeholder="Write a reply\u2026",a.value=o.get(t.id)?.text??"";let x=r("label",g,"","review"),T=r("input",x);T.type="checkbox",x.append(" "+Be);let A=r("footer",g),X=r("small",A),N=r("button",A,"Send reply");N.disabled=K.hidden=A.hidden=x.hidden=!0;let p,te="",y=o.get(t.id)?.parentId,H=!1,P=()=>{if(!p)return;let c=o.get(t.id),f=p.shared&&!!c&&c.audience!==p.audience;(!f||te!==p.audience)&&(T.checked=!1),te=p.audience,x.hidden=!f||!p.canComment,K.hidden=A.hidden=!p.canComment&&!a.value,N.disabled=H||!p.canComment||!a.value.trim()||f&&!T.checked,X.textContent=p.canComment?p.audience:"You have view-only access."};T.onchange=P;let B=()=>{p&&(a.value?o.set(t.id,{text:a.value,parentId:y,audience:o.get(t.id)?.audience??p.audience}):o.delete(t.id),P())};a.oninput=B;function M(){let c=p?.comments.find(f=>f.id===y);_.hidden=!c,s.textContent=c?"Your reply":"Reply to this "+d,V.textContent=c?"Replying to "+(c.name??"Reader")+" \xB7 "+c.text:""}function R(c){H||(y=c,M(),B(),a.focus())}U.onclick=()=>R(),a.onkeydown=c=>{c.key==="Enter"&&(c.metaKey||c.ctrlKey)&&(c.preventDefault(),g.requestSubmit())};let ae=!1;async function ve(){if(ae||H||i!==$())return;ae=!0;let c=await q({type:"thread",url:location.href,...m});if(ae=!1,I!==h||i!==$()||H)return;if(c.login||c.changed){ee(c.error??`Sign in to ${O} to view this discussion.`,he),k(c.login?[]:n.filter(ne=>ne!==t)),F();return}if(c.error){S.hidden=!1,S.textContent=c.error;return}let f=c.data;v.classList.toggle("can-reply",f.canComment&&f.shared);let oe=p?.comments??[],G=oe.every((ne,we)=>ne.id===f.comments[we]?.id);if(!G||oe.length!==f.comments.length){let ne=!p||v.scrollHeight-v.clientHeight-v.scrollTop<12;G||v.replaceChildren();let we=new Map(f.comments.map(j=>[j.id,j]));for(let j of f.comments.slice(G?oe.length:0)){let ke=r("div",v,"","byline"),He=j.name??"Reader",nt=be(ke,He+" \u2197",de({id:m.linkId,focus:j.id}));nt.title=`Open this comment in ${O}`;let Ie=j.parentId&&j.parentId!==m.focus&&we.get(j.parentId);Ie&&r("span",ke,"to "+(Ie.name??"Reader"));let Se=r("button",ke,"Reply");Se.type="button",Se.setAttribute("aria-label","Reply to "+He),Se.onclick=()=>R(j.id),r("p",v,j.text)}ne&&(v.scrollTop=v.scrollHeight)}p=f,M(),S.hidden=f.canComment||!!a.value,S.textContent="You have view-only access.",P(),tt(f)}async function tt(c){if(document.visibilityState!=="visible")return;let f=c.unread.filter(G=>!C.has(G));for(let G of[m.focus,...c.comments.map(ne=>ne.id)])C.add(G);if(!f.length)return;if((await q({type:"read",url:location.href,commentIds:f})).data)F();else for(let G of f)C.delete(G)}Ge=window.setInterval(()=>{document.visibilityState==="visible"&&ve()},15e3),await ve(),g.onsubmit=async c=>{if(c.preventDefault(),N.disabled||!p||i!==$())return;H=N.disabled=a.disabled=!0,w.disabled=!0,N.textContent="Sending\u2026";let f=await q({type:"reply",text:a.value.trim(),parentId:y,shared:p.shared,audience:p.audience,url:location.href,...m});if(!(I!==h||i!==$())){if(f.login||f.error){S.hidden=!1,S.textContent=f.error??`Sign in to ${O} to reply.`,H=a.disabled=!1,w.disabled=!1,N.textContent="Send reply",P(),f.changed&&ve();return}Y(),ee("Reply sent",de(f.data)),F()}}}function je(n,e){return Array.from(n.getClientRects()).some(o=>e.clientX>=o.left&&e.clientX<=o.right&&e.clientY>=o.top&&e.clientY<=o.bottom)}function et(n,e,o){let t=Math.min(o,innerHeight-n.offsetHeight-8);n.style.left=Math.max(8,Math.min(e,innerWidth-n.offsetWidth-8))+"px",n.style.top=Math.max(8,t)+"px"}function Fe(n){if(!n.isTrusted||n.target===Q)return;re?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let o=e.getRangeAt(0).cloneRange();if(o.commonAncestorContainer.getRootNode()!==document||o.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!o.toString().trim())return;if(o.toString().length>2e4){ee("Choose a passage shorter than 20,000 characters.");return}if(me)return me(o);let t=o.getBoundingClientRect();se();let i=r("button",Z,"Highlight","tool");re=i;let d=n instanceof MouseEvent?n.clientX:t.left;et(i,d-i.offsetWidth/2,t.top>54?t.top-48:t.bottom+8),i.onmousedown=l=>l.preventDefault(),i.onclick=()=>void Ae(o),n instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var Ee=0;function ye(){Ee++,J.clear(),Me(),W?.remove(),pe.remove()}async function F(){let n=++Ee,e=ie,o=await q({type:"restore",url:location.href});if($()!==e||n!==Ee||o.error)return;let t=o.data;if(!t){ye(),ue&&Y();return}J.clear(),W?.remove();let i=Ye();for(let d of t.marks){let l=i(d);l&&J.set(l,{...d,quote:l.toString().trim()})}Me(),t.settings.everywhere||t.settings.site?pe.remove():(se(),pe.show(t,t.settings.place)),ue?.(t.links)}function ge(){$()!==ie&&(ie=$(),Y(),ye(),F())}if(location.origin==="http://localhost:3000"){let n=()=>void q({type:"sync",url:location.href});n(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&n()});let e=o=>{if(!o.isTrusted||o.button>1||!(o.target instanceof Element))return;let t=o.target.closest("a[data-knotion-original]");t&&q({type:"original",url:t.href})};document.addEventListener("click",e,!0),document.addEventListener("auxclick",e,!0)}else{chrome.runtime.onMessage.addListener((e,o)=>{if(o.id===chrome.runtime.id){if(e.type==="discuss"){ge(),Je()||(e.list?Ze():Ae());return}e.type==="synced"&&(e.switched&&(I&&ee(`Your ${O} account changed.`),Y(),ye()),ge(),F())}}),window.addEventListener("pagehide",()=>{Y(),ye()}),window.addEventListener("pageshow",e=>{e.persisted&&F()}),window.addEventListener("focus",()=>{I||F()}),document.addEventListener("mouseup",e=>{ge(),Fe(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&Y(),e.key==="Shift"&&!I&&Fe(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])Z.addEventListener(e,o=>{e==="keydown"&&o.key==="Escape"&&Qe(),o.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==Q&&re?.remove()}),window.addEventListener("scroll",()=>{re?.remove(),W?.remove()},!0);let n;document.addEventListener("click",e=>{if(!e.isTrusted||!J.size||I||e.target===Q||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let o=[...J].filter(([t])=>je(t,e)).map(([,t])=>t);o.length&&xe(o)}),document.addEventListener("mousemove",e=>{if(!(!J.size||I)){for(let[o,t]of J)if(je(o,e)){if(n===o&&W?.isConnected)return;n=o,W?.remove(),se(),W=r("div",Z,void 0,"tooltip");let i=(t.author.name??"Reader")+" \xB7 Click to discuss";r("strong",W,i),t.text&&r("p",W,t.text),et(W,e.clientX+10,e.clientY+18);return}W?.remove()}}),window.navigation.addEventListener("currententrychange",ge),F()}})();
