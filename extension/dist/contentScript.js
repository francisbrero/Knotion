"use strict";(()=>{async function z(o){try{let e=await chrome.runtime.sendMessage(o);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:"This link changed. Reopen Knotion to check who can see it."};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:"Couldn\u2019t reach Knotion. Check your connection and try again."}}var B="http://localhost:3000/dashboard";function Y({id:o,focus:e}){return B+"/"+encodeURIComponent(o)+(e?"?focus="+encodeURIComponent(e):"")}function de(o,e,t){o.replaceChildren(new Option("No collection",""));for(let n of e){let i=n.name+(n.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,n.id))}o.onchange=()=>{let n=e.find(i=>i.id===o.value);t.textContent=n?.shared?"Shared with "+n.name:"Only you"},o.onchange()}function ce(o){let e=[];for(let t=o;t&&t!==document;t=t.parentNode){let n=1;for(let a=t.previousSibling;a;a=a.previousSibling)a.nodeName===t.nodeName&&n++;let i=t.nodeType===Node.TEXT_NODE?"text()":t.nodeName.toLowerCase();e.unshift(i+"["+n+"]")}return"/"+e.join("/")}function pe(o){return{startContainer:ce(o.startContainer),startOffset:o.startOffset,endContainer:ce(o.endContainer),endOffset:o.endOffset}}function ue(o){let e=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Ee(o,e){try{let t=JSON.parse(o),n=ue(t.startContainer),i=ue(t.endContainer);if(!n||!i)return;let a=document.createRange();if(a.setStart(n,t.startOffset),a.setEnd(i,t.endOffset),!a.collapsed&&(!e||a.toString().trim()===e))return a}catch{}}function Re(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],t="";for(;o.nextNode();){let n=o.currentNode;if(n.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){t+="\0";continue}n.nodeValue&&(e.push({node:n,offset:t.length}),t+=n.nodeValue)}return{text:t,nodes:e}}function fe(){let o;return({rangeSelector:e,quote:t,rangeStart:n,rangeEnd:i})=>{if(e){let g=Ee(e,t);if(g)return g}if(!t||!document.body)return;o??=Re();let{text:a,nodes:l}=o,m=a.indexOf(t);if(m<0||a.lastIndexOf(t)!==m)return;let b=!e&&n!=null&&i!=null&&n>=0&&n<i&&i<=t.length,M=m+(b?n:0),h=m+(b?i:t.length),d=l.findLast(g=>g.offset<=M),y=l.findLast(g=>g.offset<h);if(!d||!y)return;let k=document.createRange();return k.setStart(d.node,M-d.offset),k.setEnd(y.node,h-y.offset),k}}var he=`:host {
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
`;var H=document.createElement("div"),D=H.attachShadow({mode:"closed"}),ye=new CSSStyleSheet;ye.replaceSync(he);D.adoptedStyleSheets=[ye];H.style.setProperty("all","initial","important");H.style.setProperty("display","contents","important");var T=new Map,P=location.href,W,S,ve,U,L,ge=!1;function r(o,e,t,n){let i=document.createElement(o);return n&&(i.className=n),t&&(i.textContent=t),e.appendChild(i),i}function J(){if(H.isConnected||document.documentElement.appendChild(H),!ge){ge=!0;for(let[o,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let t=chrome.runtime.getURL("fonts/"+e+".woff2"),n=new FontFace(o,"url("+t+")",{weight:"200 800"});document.fonts.add(n),n.load().catch(()=>{})}}}function j(o,e,t,n){let i=r("a",o,e,n);return i.href=t,i.target="_blank",i.rel="noreferrer noopener",i}function G(o,e){J(),D.querySelector(".toast")?.remove();let t=r("div",D,o,"toast");t.setAttribute("role","status"),e&&j(t,"View in Knotion \u2197",e),setTimeout(()=>t.remove(),5e3)}function re(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...T.keys()))}function O(){window.clearInterval(ve),U=void 0,S?.remove(),S=void 0,W?.remove(),W=void 0,L?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function we(o){O(),J();let e=r("aside",D,"","panel");S=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",o);let t=r("header",e),n=r("div",t,"","brand"),i=r("img",n);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),n.append("Knotion");let a=r("button",t,"\xD7","close");return a.setAttribute("aria-label","Close"),a.onclick=O,e}function ie(o,e,t,n){let i=r("label",o),a=r("input",i);return a.name="destination",a.type="radio",a.checked=t,a.onchange=()=>{a.checked&&n()},r("span",i,e),a}async function Te(o){let e=o,t=P,n=we("Save a highlight to Knotion"),i=r("form",n);r("h2",i,"Highlight");let a=r("blockquote",i);r("p",i,"Select a different phrase on the page to change the highlight.");let l=r("label",i,"Add a note"),m=r("textarea",l);m.maxLength=1e4,m.rows=2,m.placeholder="What stood out?";let b=r("fieldset",i);r("legend",b,"Save to"),b.hidden=!0;let M=r("label",i,"Collection"),h=r("select",M);M.hidden=!0;let d=r("p",i);d.setAttribute("role","alert"),d.hidden=!0;let y=r("footer",i),k=r("small",y,"Checking your library\u2026"),g=r("button",y,"Save highlight");g.disabled=!0;let A=!1,v,p=c=>{d.hidden=!1,d.textContent=c};U=c=>{if(A)return;e=c,a.textContent=c.toString().trim();let x=c.getBoundingClientRect();n.classList.toggle("left",x.left+x.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(c))},U(e),window.getSelection()?.removeAllRanges(),m.focus({preventScroll:!0});function N(){k.textContent="Sign in, then reopen the highlight.",g.hidden=!0,j(y,"Sign in \u2197",B,"action")}let I=await z({type:"prepare",url:t});if(S!==n)return;if(I.login)return N();if(I.error){k.textContent="",p(I.error);return}let{personal:C,discussions:X,choices:K}=I.data;(C||X.length)&&_(t),C||de(h,K,k);let f=c=>{v=c,M.hidden=!!v,v?k.textContent=v.audience:h.dispatchEvent(new Event("change"))};if(X.length){b.hidden=!1,ie(b,"My library",!0,()=>f(C));for(let c of X){let x=ie(b,"Shared by "+(c.owner??"a reader")+(c.canComment?"":" \xB7 View only"),!1,()=>f(c));x.disabled=!c.canComment}}f(C),g.disabled=!1,i.onsubmit=async c=>{if(c.preventDefault(),A)return;if(location.href!==t||e.toString().trim()!==a.textContent){p("This page changed. Select the passage again.");return}A=m.disabled=h.disabled=b.disabled=g.disabled=!0,d.hidden=!0,g.textContent="Saving\u2026";let x=m.value.trim(),q=pe(e),E=await z({type:"highlight",url:t,title:document.title,quote:a.textContent,text:x,range:q,collectionId:!v&&h.value?h.value:null,linkId:v?.id,shared:v?.shared??!!K.find(V=>V.id===h.value)?.shared});if(A=m.disabled=h.disabled=b.disabled=g.disabled=!1,g.textContent="Save highlight",E.login)return N();if(E.error)return p(E.error);S===n&&O(),location.href===t&&(T.set(e,{text:x,quote:a.textContent,id:E.data.focus,linkId:E.data.id,author:E.data.author,owner:v&&v!==C?v.owner??"a reader":null}),re(),G("Highlight saved",Y(E.data)))}}async function Se(o,e=0,t=new Map){let n=o[e];if(!n)return;let i=P,a=we("Highlight discussion"),l=r("form",a),m={linkId:n.linkId,focus:n.id,url:i};if(r("h2",l,"Highlight discussion"),o.length>1){let s=r("fieldset",l);r("legend",s,"Overlapping highlights ("+o.length+")"),o.forEach((u,w)=>ie(s,(u.owner?"Shared by "+u.owner:"My library")+" \xB7 "+(u.text||u.quote||"Highlight").slice(0,60),w===e,()=>void Se(o,w,t)))}r("blockquote",l,n.quote??"Saved selection");let b=j(l,"Open discussion in Knotion \u2197",Y({id:n.linkId,focus:n.id})),M=l.querySelector("input:checked");M?M.focus():b.focus({preventScroll:!0});let h=r("p",l,"Loading discussion\u2026","thread-status");h.setAttribute("role","status");let d=r("div",l,"","thread");d.setAttribute("role","log");let y=r("div",l,"","reply-target");y.hidden=!0;let k=r("span",y),g=r("button",y,"\xD7","close");g.type="button",g.setAttribute("aria-label","Reply to the highlight instead");let A=r("label",l),v=r("span",A,"Reply to this highlight"),p=r("textarea",A);p.maxLength=1e4,p.rows=2,p.placeholder="Write a reply\u2026",p.value=t.get(n.id)?.text??"";let N=r("label",l,"","review"),I=r("input",N);I.type="checkbox",N.append(" This article is now shared. Allow invited readers to see this draft.");let C=r("footer",l),X=r("small",C),K=r("button",C,"Send reply");K.disabled=A.hidden=C.hidden=N.hidden=!0;let f,c=t.get(n.id)?.parentId,x=!1,q=()=>{if(!f)return;let s=f.shared&&t.get(n.id)?.startedPrivate;s||(I.checked=!1),N.hidden=!s||!f.canComment,A.hidden=C.hidden=!f.canComment&&!p.value,K.disabled=x||!f.canComment||!p.value.trim()||!!s&&!I.checked,X.textContent=f.canComment?f.audience:"You have view-only access."};I.onchange=q;let E=()=>{f&&(p.value?t.set(n.id,{text:p.value,parentId:c,startedPrivate:!f.shared||!!t.get(n.id)?.startedPrivate}):t.delete(n.id),q())};p.oninput=E;function V(){let s=f?.comments.find(u=>u.id===c);y.hidden=!s,v.textContent=s?"Your reply":"Reply to this highlight",k.textContent=s?"Replying to "+(s.name??"Reader")+" \xB7 "+s.text:""}function ae(s){x||(c=s,V(),E(),p.focus())}g.onclick=()=>ae(),p.onkeydown=s=>{s.key==="Enter"&&(s.metaKey||s.ctrlKey)&&(s.preventDefault(),l.requestSubmit())};let $=!1;async function Q(){if($||x||i!==location.href)return;$=!0;let s=await z({type:"thread",...m});if($=!1,S!==a||i!==location.href||x)return;if(s.login||s.changed){O(),G(s.error??"Sign in to Knotion to view this discussion.",B),_(i);return}if(s.error){h.hidden=!1,h.textContent=s.error;return}let u=s.data;d.classList.toggle("can-reply",u.canComment&&u.shared);let w=f?.comments??[],Z=w.every((ee,te)=>ee.id===u.comments[te]?.id);if(!Z||w.length!==u.comments.length){let ee=!f||d.scrollHeight-d.clientHeight-d.scrollTop<12;Z||d.replaceChildren();let te=new Map(u.comments.map(R=>[R.id,R]));for(let R of u.comments.slice(Z?w.length:0)){let ne=r("div",d,"","byline"),se=R.name??"Reader",Ce=j(ne,se+" \u2197",Y({id:m.linkId,focus:R.id}));Ce.title="Open this comment in Knotion";let le=R.parentId&&R.parentId!==m.focus&&te.get(R.parentId);le&&r("span",ne,"to "+(le.name??"Reader"));let oe=r("button",ne,"Reply");oe.type="button",oe.setAttribute("aria-label","Reply to "+se),oe.onclick=()=>ae(R.id),r("p",d,R.text)}ee&&(d.scrollTop=d.scrollHeight)}f=u,V(),h.hidden=u.canComment||!!p.value,h.textContent="You have view-only access.",q()}ve=window.setInterval(()=>{document.visibilityState==="visible"&&Q()},15e3),await Q(),l.onsubmit=async s=>{if(s.preventDefault(),K.disabled||!f||i!==location.href)return;x=K.disabled=p.disabled=!0;let u=l.querySelector("fieldset");u&&(u.disabled=!0),K.textContent="Sending\u2026";let w=await z({type:"reply",text:p.value.trim(),parentId:c,shared:f.shared,...m});if(!(S!==a||i!==location.href)){if(w.login||w.error){h.hidden=!1,h.textContent=w.error??"Sign in to Knotion to reply.",x=p.disabled=!1,u&&(u.disabled=!1),K.textContent="Send reply",q(),w.changed&&Q();return}O(),G("Reply sent",Y(w.data))}}}function me(o,e){return Array.from(o.getClientRects()).some(t=>e.clientX>=t.left&&e.clientX<=t.right&&e.clientY>=t.top&&e.clientY<=t.bottom)}function ke(o,e,t){let n=Math.min(t,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(e,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,n)+"px"}function xe(o){if(!o.isTrusted||o.target===H)return;W?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let t=e.getRangeAt(0).cloneRange();if(t.commonAncestorContainer.getRootNode()!==document||t.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!t.toString().trim())return;if(t.toString().length>2e4){G("Choose a passage shorter than 20,000 characters.");return}if(U)return U(t);let n=t.getBoundingClientRect();J();let i=r("button",D,"Highlight","tool");W=i;let a=o instanceof MouseEvent?o.clientX:n.left;ke(i,a-i.offsetWidth/2,n.top>54?n.top-48:n.bottom+8),i.onmousedown=l=>l.preventDefault(),i.onclick=()=>void Te(t),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var be=0;async function _(o){let e=++be,t=await z({type:"restore",url:o});if(location.href!==o||e!==be||!t.data&&!t.login)return;T.clear(),L?.remove();let n=fe();for(let i of t.data??[]){let a=n(i);a&&T.set(a,{...i,quote:a.toString().trim()})}re()}function F(){location.href!==P&&(P=location.href,O(),T.clear(),re(),_(P))}if(location.origin==="http://localhost:3000"){let o=e=>{if(!e.isTrusted||e.button>1||!(e.target instanceof Element))return;let t=e.target.closest("a[data-knotion-original]");t&&z({type:"original",url:t.href})};document.addEventListener("click",o,!0),document.addEventListener("auxclick",o,!0)}else{chrome.runtime.onMessage.addListener((e,t)=>{t.id===chrome.runtime.id&&e.type==="show-highlights"&&e.url===location.href&&(F(),_(P))}),window.addEventListener("focus",()=>{T.size&&!S&&_(location.href)}),document.addEventListener("mouseup",e=>{F(),xe(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&O(),e.key==="Shift"&&!S&&xe(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])D.addEventListener(e,t=>{e==="keydown"&&t.key==="Escape"&&O(),t.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==H&&W?.remove()}),window.addEventListener("scroll",()=>{W?.remove(),L?.remove()},!0);let o;document.addEventListener("click",e=>{if(!e.isTrusted||!T.size||S||e.target===H||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let t=[...T].filter(([n])=>me(n,e)).map(([,n])=>n);t.length&&Se(t)}),document.addEventListener("mousemove",e=>{if(!(!T.size||S)){for(let[t,n]of T)if(me(t,e)){if(o===t&&L?.isConnected)return;o=t,L?.remove(),J(),L=r("div",D,void 0,"tooltip");let i=(n.author.name??"Reader")+" \xB7 Click to discuss";r("strong",L,i),n.text&&r("p",L,n.text),ke(L,e.clientX+10,e.clientY+18);return}L?.remove()}}),window.addEventListener("popstate",F),window.addEventListener("hashchange",F),window.navigation?.addEventListener("navigatesuccess",F),_(P)}})();
