"use strict";(()=>{var _="HighlightClub";var nt=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function ot(o){let e=(o.split("=")[0]??"").toLowerCase();return e.startsWith("utm_")||nt.has(e)}var He=o=>o.split("&").filter(e=>e&&!ot(e)).join("&");function Ie(o){let e=new URL(o);e.search=He(e.search.slice(1));let[n="",...t]=e.hash.split("?"),i=He(t.join("?")),a=/^#!|\//.test(n)||i;return e.hash=a?n+(i&&"?"+i):"",e.href}async function q(o){try{let e=await chrome.runtime.sendMessage(o);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:`This link changed. Reopen ${_} to check who can see it.`};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:`Couldn\u2019t reach ${_}. Check your connection and try again.`}}var fe=(o,e)=>o+" "+e+(o===1?"":"s"),he="http://localhost:3000/dashboard";function de({id:o,focus:e}){return he+"/"+encodeURIComponent(o)+(e?"?focus="+encodeURIComponent(e):"")}function Oe(o,e,n){o.replaceChildren(new Option("No collection",""));for(let t of e){let i=t.name+(t.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,t.id))}o.onchange=()=>{let t=e.find(i=>i.id===o.value);n.textContent=t?.audience??"Only you"},o.onchange()}var z=8,le=4,it=8,rt=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(o=>"[role="+o+"]")].join(),st="iframe,embed,object,video",Ne=o=>o.width>innerWidth/2&&o.height>innerHeight/2;function _e(o){let e=o.getRootNode();return o.parentElement??(e instanceof ShadowRoot?e.host:null)}function at(o){if(getComputedStyle(o).cursor!=="pointer")return!1;let e=o;for(let n=_e(o);n&&getComputedStyle(n).cursor==="pointer";n=_e(n))e=n;return!e.contains(document.body)&&!Ne(e.getBoundingClientRect())}function De(o,e,n,t=[]){for(let i of o.querySelectorAll("*")){if(i===n)continue;let a=i instanceof HTMLElement&&chrome.dom.openOrClosedShadowRoot(i);a&&De(a,e,n,t);let b=i.matches(st),x=[...i.getClientRects()].filter(u=>u.width>0&&u.height>0&&u.bottom>0&&u.top<innerHeight&&(u.left<e||u.right>document.documentElement.clientWidth-e)&&(b||!Ne(u)));!x.length||getComputedStyle(i).pointerEvents==="none"||!i.matches(rt)&&!at(i)||i.checkVisibility({checkVisibilityCSS:!0})&&t.push(...x)}return t}function Pe(o,e,n){let t=document.createElement("button"),i=document.createElement("img");i.alt="";let a=document.createElement("span"),b=document.createElement("b");t.append(i,a,b),t.className="marker",t.type="button",t.title="Drag or use the arrow keys to move";let x={right:!0,top:.5},u,S,c=!1,m=()=>Math.max(1,innerHeight-t.offsetHeight-2*z),T=s=>s?document.documentElement.clientWidth-t.offsetWidth-z:z;function k(){let s=t.offsetWidth,l=t.offsetHeight,w=De(document,z+s+le,o),L=(D,B)=>{let I=T(D);return!w.some(h=>h.left<I+s+le&&h.right>I-le&&h.top<B+l+le&&h.bottom>B-le)};return(D,B,I=[1,-1])=>{for(let h=0;h<=innerHeight;h+=it)for(let G of I){let f=B+G*h;if(f>=z&&f<=z+m()&&L(D,f))return{right:D,y:f}}}}function y(s){u=s,t.style.visibility=s?"visible":"hidden",s&&(t.style.left=s.right?"auto":z+"px",t.style.right=s.right?z+"px":"auto",t.style.top=s.y+"px")}function R(s=!0){if(t.parentNode&&n.mount(),!t.isConnected||S&&c)return;let l=k(),w=s&&u&&l(u.right,u.y,[0]),L=z+x.top*m();y(w||l(x.right,L)||l(!x.right,L))}function N(s){x={right:s.right,top:(s.y-z)/m()},n.move(x)}let g,C=s=>()=>{g??=window.setTimeout(()=>{g=void 0,document.visibilityState==="visible"&&R()},s)},v=C(150),P=new MutationObserver(C(1e3)),V;function Y(){P.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),V=window.setInterval(v,2500),window.addEventListener("scroll",v,{capture:!0,passive:!0}),window.addEventListener("resize",v)}function H(){P.disconnect(),window.removeEventListener("scroll",v,{capture:!0}),window.removeEventListener("resize",v),window.clearInterval(V),window.clearTimeout(g),g=void 0,S=void 0,u=void 0,t.remove()}return t.onpointerdown=s=>{s.button===0&&(c=!1,S={x:s.clientX,y:s.clientY},t.setPointerCapture(s.pointerId))},t.onpointermove=s=>{S&&(Math.hypot(s.clientX-S.x,s.clientY-S.y)>4&&(c=!0),c&&(t.style.right="auto",t.style.left=s.clientX-t.offsetWidth/2+"px",t.style.top=s.clientY-t.offsetHeight/2+"px"))},t.onpointerup=s=>{if(S=void 0,!c)return;let l=s.clientY-t.offsetHeight/2;N({right:s.clientX>innerWidth/2,y:Math.min(z+m(),Math.max(z,l))}),R(!1)},t.onpointercancel=()=>{S=void 0,c=!1,R(!1)},t.onclick=()=>{c?c=!1:n.open()},t.onkeydown=s=>{if(c=!1,!u||!s.key.startsWith("Arrow")||s.altKey||s.ctrlKey||s.metaKey||s.shiftKey)return;let l=k(),w;s.key==="ArrowUp"?w=l(u.right,u.y-24,[-1]):s.key==="ArrowDown"?w=l(u.right,u.y+24,[1]):s.key==="ArrowLeft"?w=l(!1,u.y):w=l(!0,u.y),s.preventDefault(),w&&(y(w),N(w))},{remove:H,focus:()=>t.focus({preventScroll:!0}),show({comments:s,unread:l},w){let L=!w||w.right===x.right&&w.top===x.top;w&&(x=w),a.textContent=String(s),b.textContent=l>99?"99+":String(l),b.hidden=!l,t.setAttribute("aria-label",fe(s,"comment")+(l?`, ${l} unread`:"")+". Open discussions on this page"),t.isConnected||(i.src=chrome.runtime.getURL("icons/icon48.png"),e.prepend(t),Y()),R(L)}}}function qe(o){let e=[];for(let n=o;n&&n!==document;n=n.parentNode){let t=1;for(let a=n.previousSibling;a;a=a.previousSibling)a.nodeName===n.nodeName&&t++;let i=n.nodeType===Node.TEXT_NODE?"text()":n.nodeName.toLowerCase();e.unshift(i+"["+t+"]")}return"/"+e.join("/")}function Ke(o){return{startContainer:qe(o.startContainer),startOffset:o.startOffset,endContainer:qe(o.endContainer),endOffset:o.endOffset}}function ze(o){let e=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function dt(o,e){try{let n=JSON.parse(o),t=ze(n.startContainer),i=ze(n.endContainer);if(!t||!i)return;let a=document.createRange();if(a.setStart(t,n.startOffset),a.setEnd(i,n.endOffset),!a.collapsed&&(!e||a.toString().trim()===e))return a}catch{}}function lt(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],n="";for(;o.nextNode();){let t=o.currentNode;if(t.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){n+="\0";continue}t.nodeValue&&(e.push({node:t,offset:n.length}),n+=t.nodeValue)}return{text:n,nodes:e}}function We(){let o;return({rangeSelector:e,quote:n,rangeStart:t,rangeEnd:i})=>{if(e){let y=dt(e,n);if(y)return y}if(!n||!document.body)return;o??=lt();let{text:a,nodes:b}=o,x=a.indexOf(n);if(x<0||a.lastIndexOf(n)!==x)return;let u=!e&&t!=null&&i!=null&&t>=0&&t<i&&i<=n.length,S=x+(u?t:0),c=x+(u?i:n.length),m=b.findLast(y=>y.offset<=S),T=b.findLast(y=>y.offset<c);if(!m||!T)return;let k=document.createRange();return k.setStart(m.node,S-m.offset),k.setEnd(T.node,c-T.offset),k}}var $e=`:host {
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
`;var ee=document.createElement("div"),U=ee.attachShadow({mode:"closed"}),je=new CSSStyleSheet;je.replaceSync($e);U.adoptedStyleSheets=[je];ee.style.setProperty("all","initial","important");ee.style.setProperty("display","contents","important");var Z=new Map,K=()=>Ie(location.href),ie=K(),ue,ce=!1,ye,re,A,Ve,me,$,Ye=!1;function r(o,e,n,t){let i=document.createElement(o);return t&&(i.className=t),n&&(i.textContent=n),e.appendChild(i),i}function se(){if(ee.isConnected||document.documentElement.appendChild(ee),!Ye){Ye=!0;for(let[o,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let n=chrome.runtime.getURL("fonts/"+e+".woff2"),t=new FontFace(o,"url("+n+")",{weight:"200 800"});document.fonts.add(t),t.load().catch(()=>{})}}}function be(o,e,n,t){let i=r("a",o,e,t);return i.href=n,i.target="_blank",i.rel="noreferrer noopener",i}function te(o,e){se(),U.querySelector(".toast")?.remove();let n=r("div",U,o,"toast");n.setAttribute("role","status"),e&&be(n,`View in ${_} \u2197`,e),setTimeout(()=>n.remove(),5e3)}function Ee(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...Z.keys()))}var pe=Pe(ee,U,{mount:se,open:()=>{Be()||Qe()},move:o=>void q({type:"marker",url:location.href,place:o})});function Be(){let o=!!ye?.();return o&&te("Send your draft or close it first."),o}function j(){window.clearInterval(Ve),me=void 0,ue=void 0,ye=void 0,ce=!1,A?.remove(),A=void 0,re?.remove(),re=void 0,$?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function Ge(){let o=ce;j(),o&&pe.focus()}function Re(o){j(),se();let e=r("aside",U,"","panel");A=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",o);let n=r("header",e),t=r("div",n,"","brand"),i=r("img",t);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),t.append(_);let a=r("button",n,"\xD7","close");return a.setAttribute("aria-label","Close"),a.onclick=Ge,e}function Se(o,e,n,t){let i=r("label",o),a=r("input",i);return a.name="destination",a.type="radio",a.checked=n,a.onchange=()=>{a.checked&&t()},r("span",i,e),a}function Je(o){let e=r("label",o,"","review"),n=r("input",e);return n.type="checkbox",e.append(" Who can read this changed. Send it to the readers shown below."),e.hidden=!0,{review:e,consent:n}}async function Le(o){let e=o,n=ie,t=o?{title:`Save a highlight to ${_}`,heading:"Highlight",label:"Add a note",placeholder:"What stood out?",passage:"highlight",send:"Save highlight",sending:"Saving\u2026",sent:"Highlight saved",moved:"This page changed. Select the passage again."}:{title:"Discuss this page",heading:"Discuss this page",label:"Comment",placeholder:"What do you think of this page?",passage:"passage",send:"Send comment",sending:"Sending\u2026",sent:"Comment sent",moved:"This page changed. Reopen this panel."},i=Re(t.title),a=r("form",i);r("h2",a,t.heading);let b=r("blockquote",a),x=r("p",a),u=r("button",a,"Remove passage","quiet");u.type="button";let S=r("label",a,t.label),c=r("textarea",S);c.maxLength=1e4,c.rows=2,c.placeholder=t.placeholder;let m=r("fieldset",a),T=r("legend",m,"Save to");m.hidden=!0;let k=r("label",a,"Collection"),y=r("select",k);k.hidden=!0;let R=r("label",a,"Invite someone by email"),N=r("input",R);N.type="email",N.maxLength=254,N.placeholder="Optional",r("small",R,"Once they accept, they can read and comment on everything here."),R.hidden=!0;let g=r("p",a);g.setAttribute("role","alert"),g.hidden=!0;let{review:C,consent:v}=Je(a),P=r("footer",a),V=r("small",P,"Checking your library\u2026"),Y=r("button",P,t.send),H=!1,s,l,w=f=>{g.hidden=!1,g.textContent=f},L=()=>{b.hidden=!e,u.hidden=!e||!!o,x.textContent=e?`Select a different phrase on the page to change the ${t.passage}.`:"To discuss one passage, select it on the page.",c.disabled=u.disabled=y.disabled=m.disabled=v.disabled=H,N.disabled=H||R.hidden,Y.textContent=H?t.sending:t.send,Y.disabled=H||!l||!e&&!c.value.trim()||!C.hidden&&!v.checked},D=f=>{if(!H){if(e=f,b.textContent=f?.toString().trim()??"",f){let O=f.getBoundingClientRect();i.classList.toggle("left",O.left+O.width/2>window.innerWidth*.58)}"highlights"in CSS&&(f?CSS.highlights.set("knotion-selection",new Highlight(f)):CSS.highlights.delete("knotion-selection")),L()}};me=D,ye=()=>!!c.value.trim()||!!N.value.trim()||!o&&!!e,D(e),u.onclick=()=>{D(),c.focus({preventScroll:!0})},c.oninput=v.onchange=L,window.getSelection()?.removeAllRanges(),c.focus({preventScroll:!0});function B(){V.textContent="Sign in, then reopen this panel.",Y.hidden=!0,be(P,"Sign in \u2197",he,"action")}let I=()=>{v.checked=!1,L()};y.addEventListener("change",I);let h=f=>{s=f,k.hidden=!!s,R.hidden=!!s&&!s.owned,s?V.textContent=s.audience:y.dispatchEvent(new Event("change")),I()};async function G(){let f=await q({type:"prepare",url:location.href});if(A!==i)return;if(f.login)return B();if(f.error)return l||(V.textContent=""),w(f.error);let O=f.data.personal,W=f.data.discussions,J=y.value;l=f.data.choices,(O||W.length)&&F(),Oe(y,l,V),l.some(M=>M.id===J)&&(y.value=J);let E=W.find(M=>M.id===s?.id&&M.canComment);s&&!s.owned&&!E&&w("You can\u2019t comment on that reader\u2019s copy anymore. This draft will go to your library."),m.hidden=!W.length,m.replaceChildren(T),Se(m,"My library",!E,()=>h(O));for(let M of W){let ae=Se(m,"Shared by "+(M.owner??"a reader")+(M.canComment?"":" \xB7 View only"),M===E,()=>h(M));ae.disabled=!M.canComment}h(E??O)}await G(),a.onsubmit=async f=>{if(f.preventDefault(),Y.disabled)return;if(K()!==n||e&&e.toString().trim()!==b.textContent){w(t.moved);return}H=!0,g.hidden=!0,L();let O=c.value.trim(),W=s?void 0:l?.find(M=>M.id===y.value),J=R.hidden?"":N.value.trim(),E=await q({type:"comment",url:location.href,title:document.title,...e&&{quote:b.textContent,range:Ke(e)},text:O,collectionId:W?.id,linkId:s?.id,shared:!!(s??W)?.shared,audience:(s??W)?.audience,invitee:J});if(E.changed){if(A!==i||K()!==n)return;await G(),C.hidden=!1,P.scrollIntoView({block:"nearest"})}if(H=!1,L(),E.login)return B();if(!E.changed){if(E.error)return w(E.error);A===i&&j(),K()===n&&(e&&Z.set(e,{text:O,quote:b.textContent,id:E.data.focus,linkId:E.data.id,author:E.data.author,owner:s&&!s.owned?s.owner??"a reader":null}),Ee(),te(J?E.data.invited?`${t.sent} and ${J} invited`:`${t.sent}. Check in ${_} who is invited.`:t.sent,de(E.data)),F())}}}async function Qe(){let o=ie,e=Re("Discussions on this page");ce=!0;let n=r("div",e,"","discussions"),t=r("h2",n,"Discussions on this page");t.tabIndex=-1,t.focus({preventScroll:!0}),r("button",n,"Discuss this page","start").onclick=()=>{Le(),ce=!0};let i=r("p",n,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let a=r("div",n),b=r("footer",n,"","hide-marker");b.hidden=!0;for(let[m,T]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])r("button",b,m,"quiet").onclick=async()=>{let k=await q({type:"marker",url:location.href,hide:T});if(k.error)return te(k.error);pe.remove(),A===e&&j(),te("Marker hidden. Use the toolbar button to show it again.")};let x,u=[],S=0,c=async m=>{let T=++S;u.some(g=>!m.includes(g))&&(u=[],x=void 0,a.replaceChildren(),i.hidden=!1,i.textContent="Loading discussions\u2026");let k=await q({type:"discussions",url:location.href});if(A!==e||o!==K()||T!==S)return;if(b.hidden=!1,k.login||k.error){x===void 0&&(i.textContent=k.error??`Sign in to ${_} to view discussions.`);return}let y=JSON.stringify(k.data);if(y===x)return;x=y;let R=k.data;u=R.map(g=>g.linkId),i.hidden=R.length>0,i.textContent="No discussions yet. Start one about the page, or select a passage.";let N=a.contains(U.activeElement);a.replaceChildren();for(let g of R){let C=r("button",a,"","thread-item"),v=g.author.name??"Reader";g.note?r("span",C,g.text||"Page note"):r("q",C,g.quote??"Saved selection"),r("small",C,[g.note?"Page note by "+v:v,g.owner&&"Shared by "+g.owner,fe(g.comments,"comment")].filter(Boolean).join(" \xB7 ")),g.unread&&r("b",C,g.unread+" unread"),C.onclick=()=>{xe([g]),ce=!0}}N&&t.focus({preventScroll:!0})};ue=m=>void c(m),await c([])}async function xe(o,e=0,n=new Map){let t=o[e];if(!t)return;let i=ie,a=t.note?"page note":"highlight",b=t.note?"Page note":"Highlight discussion",x=Re(b),u=new Map,S=d=>{for(let p of o.filter(oe=>!d.includes(oe)))n.delete(p.id),u.get(p)?.remove();o=d,d.length?d.includes(t)?d.length===1?y.remove():R.textContent=k():xe(d,0,n):j()};ue=d=>S(o.filter(p=>d.includes(p.linkId))),ye=()=>n.size>0;let c=r("form",x),m={linkId:t.linkId,focus:t.id},T=new Set;r("h2",c,b);let k=()=>"Overlapping highlights ("+o.length+")",y=r("fieldset",c),R=r("legend",y,k());for(let d of o){let p=Se(y,(d.owner?"Shared by "+d.owner:"My library")+" \xB7 "+(d.text||d.quote||"Highlight").slice(0,60),d===t,()=>void xe(o,o.indexOf(d),n));u.set(d,p.parentElement)}o.length===1&&y.remove(),t.note||r("blockquote",c,t.quote??"Saved selection");let N=be(c,`Open discussion in ${_} \u2197`,de({id:t.linkId,focus:t.id})),g=c.querySelector("input:checked");g?g.focus():N.focus({preventScroll:!0});let C=r("p",c,"Loading discussion\u2026","thread-status");C.setAttribute("role","status");let v=r("div",c,"","thread");v.setAttribute("role","log");let P=r("div",c,"","reply-target");P.hidden=!0;let V=r("span",P),Y=r("button",P,"\xD7","close");Y.type="button",Y.setAttribute("aria-label","Reply to the "+a+" instead");let H=r("label",c),s=r("span",H,"Reply to this "+a),l=r("textarea",H);l.maxLength=1e4,l.rows=2,l.placeholder="Write a reply\u2026",l.value=n.get(t.id)?.text??"";let{review:w,consent:L}=Je(c),D=r("footer",c),B=r("small",D),I=r("button",D,"Send reply");I.disabled=H.hidden=D.hidden=!0;let h,G=n.get(t.id)?.parentId,f=!1,O=()=>{if(!h)return;let d=n.get(t.id);d&&d.audience!==h.audience&&(d.audience=h.audience,d.moved=!0,L.checked=!1);let p=!!d?.moved;p||(L.checked=!1),w.hidden=!p||!h.canComment,H.hidden=D.hidden=!h.canComment&&!l.value,I.disabled=f||!h.canComment||!l.value.trim()||p&&!L.checked,B.textContent=h.canComment?h.audience:"You have view-only access."};L.onchange=O;let W=()=>{h&&(l.value?n.set(t.id,{text:l.value,parentId:G,audience:n.get(t.id)?.audience??h.audience,moved:n.get(t.id)?.moved}):n.delete(t.id),O())};l.oninput=W;function J(){let d=h?.comments.find(p=>p.id===G);P.hidden=!d,s.textContent=d?"Your reply":"Reply to this "+a,V.textContent=d?"Replying to "+(d.name??"Reader")+" \xB7 "+d.text:""}function E(d){f||(G=d,J(),W(),l.focus())}Y.onclick=()=>E(),l.onkeydown=d=>{d.key==="Enter"&&(d.metaKey||d.ctrlKey)&&(d.preventDefault(),c.requestSubmit())};let M=!1;async function ae(){if(M||f||i!==K())return;M=!0;let d=await q({type:"thread",url:location.href,...m});if(M=!1,A!==x||i!==K()||f)return;if(d.login||d.changed){te(d.error??`Sign in to ${_} to view this discussion.`,he),S(d.login?[]:o.filter(ne=>ne!==t)),F();return}if(d.error){C.hidden=!1,C.textContent=d.error;return}let p=d.data;v.classList.toggle("can-reply",p.canComment&&p.shared);let oe=h?.comments??[],Q=oe.every((ne,ve)=>ne.id===p.comments[ve]?.id);if(!Q||oe.length!==p.comments.length){let ne=!h||v.scrollHeight-v.clientHeight-v.scrollTop<12;Q||v.replaceChildren();let ve=new Map(p.comments.map(X=>[X.id,X]));for(let X of p.comments.slice(Q?oe.length:0)){let we=r("div",v,"","byline"),Te=X.name??"Reader",tt=be(we,Te+" \u2197",de({id:m.linkId,focus:X.id}));tt.title=`Open this comment in ${_}`;let Ae=X.parentId&&X.parentId!==m.focus&&ve.get(X.parentId);Ae&&r("span",we,"to "+(Ae.name??"Reader"));let ke=r("button",we,"Reply");ke.type="button",ke.setAttribute("aria-label","Reply to "+Te),ke.onclick=()=>E(X.id),r("p",v,X.text)}ne&&(v.scrollTop=v.scrollHeight)}h=p,J(),C.hidden=p.canComment||!!l.value,C.textContent="You have view-only access.",O(),et(p)}async function et(d){if(document.visibilityState!=="visible")return;let p=d.unread.filter(Q=>!T.has(Q));for(let Q of[m.focus,...d.comments.map(ne=>ne.id)])T.add(Q);if(!p.length)return;if((await q({type:"read",url:location.href,commentIds:p})).data)F();else for(let Q of p)T.delete(Q)}Ve=window.setInterval(()=>{document.visibilityState==="visible"&&ae()},15e3),await ae(),c.onsubmit=async d=>{if(d.preventDefault(),I.disabled||!h||i!==K())return;f=I.disabled=l.disabled=!0,y.disabled=!0,I.textContent="Sending\u2026";let p=await q({type:"reply",text:l.value.trim(),parentId:G,shared:h.shared,audience:h.audience,url:location.href,...m});if(!(A!==x||i!==K())){if(p.login||p.error){C.hidden=!1,C.textContent=p.error??`Sign in to ${_} to reply.`,f=l.disabled=!1,y.disabled=!1,I.textContent="Send reply",O(),p.changed&&ae();return}j(),te("Reply sent",de(p.data)),F()}}}function Xe(o,e){return Array.from(o.getClientRects()).some(n=>e.clientX>=n.left&&e.clientX<=n.right&&e.clientY>=n.top&&e.clientY<=n.bottom)}function Ze(o,e,n){let t=Math.min(n,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(e,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,t)+"px"}function Fe(o){if(!o.isTrusted||o.target===ee)return;re?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let n=e.getRangeAt(0).cloneRange();if(n.commonAncestorContainer.getRootNode()!==document||n.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!n.toString().trim())return;if(n.toString().length>2e4){te("Choose a passage shorter than 20,000 characters.");return}if(me)return me(n);let t=n.getBoundingClientRect();se();let i=r("button",U,"Highlight","tool");re=i;let a=o instanceof MouseEvent?o.clientX:t.left;Ze(i,a-i.offsetWidth/2,t.top>54?t.top-48:t.bottom+8),i.onmousedown=b=>b.preventDefault(),i.onclick=()=>void Le(n),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var Ce=0;function Me(){Ce++,Z.clear(),Ee(),$?.remove(),pe.remove()}function Ue(){j(),Me(),U.querySelector(".toast")?.remove()}async function F(){let o=++Ce,e=ie,n=await q({type:"restore",url:location.href});if(K()!==e||o!==Ce||n.error)return;let t=n.data;if(!t){Me(),ue&&j();return}Z.clear(),$?.remove();let i=We();for(let a of t.marks){let b=i(a);b&&Z.set(b,{...a,quote:b.toString().trim()})}Ee(),t.settings.everywhere||t.settings.site?pe.remove():(se(),pe.show(t,t.settings.place)),ue?.(t.links)}function ge(){K()!==ie&&(ie=K(),j(),Me(),F())}if(location.origin==="http://localhost:3000"){let o=()=>void q({type:"sync",url:location.href});o(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&o()});let e=n=>{if(!n.isTrusted||n.button>1||!(n.target instanceof Element))return;let t=n.target.closest("a[data-knotion-original]");t&&q({type:"original",url:t.href})};document.addEventListener("click",e,!0),document.addEventListener("auxclick",e,!0)}else{chrome.runtime.onMessage.addListener((e,n)=>{if(n.id===chrome.runtime.id){if(e.type==="discuss"){ge(),Be()||(e.list?Qe():Le());return}if(e.type==="synced"){if(e.switched){let t=!!A;Ue(),t&&te(`Your ${_} account changed.`)}ge(),F()}}}),window.addEventListener("pagehide",Ue),window.addEventListener("pageshow",e=>{e.persisted&&F()}),window.addEventListener("focus",()=>{A||F()}),document.addEventListener("mouseup",e=>{ge(),Fe(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&j(),e.key==="Shift"&&!A&&Fe(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])U.addEventListener(e,n=>{e==="keydown"&&n.key==="Escape"&&Ge(),n.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==ee&&re?.remove()}),window.addEventListener("scroll",()=>{re?.remove(),$?.remove()},!0);let o;document.addEventListener("click",e=>{if(!e.isTrusted||!Z.size||A||e.target===ee||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let n=[...Z].filter(([t])=>Xe(t,e)).map(([,t])=>t);n.length&&xe(n)}),document.addEventListener("mousemove",e=>{if(!(!Z.size||A)){for(let[n,t]of Z)if(Xe(n,e)){if(o===n&&$?.isConnected)return;o=n,$?.remove(),se(),$=r("div",U,void 0,"tooltip");let i=(t.author.name??"Reader")+" \xB7 Click to discuss";r("strong",$,i),t.text&&r("p",$,t.text),Ze($,e.clientX+10,e.clientY+18);return}$?.remove()}}),window.navigation.addEventListener("currententrychange",ge),F()}})();
