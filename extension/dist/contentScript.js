"use strict";(()=>{var S="HighlightClub";async function D(o){try{let e=await chrome.runtime.sendMessage(o);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:`This link changed. Reopen ${S} to check who can see it.`};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:`Couldn\u2019t reach ${S}. Check your connection and try again.`}}var B="http://localhost:3000/dashboard";function Y({id:o,focus:e}){return B+"/"+encodeURIComponent(o)+(e?"?focus="+encodeURIComponent(e):"")}function ce(o,e,t){o.replaceChildren(new Option("No collection",""));for(let n of e){let i=n.name+(n.shared?" \xB7 Shared":" \xB7 Private");o.add(new Option(i,n.id))}o.onchange=()=>{let n=e.find(i=>i.id===o.value);t.textContent=n?.shared?"Shared with "+n.name:"Only you"},o.onchange()}function ue(o){let e=[];for(let t=o;t&&t!==document;t=t.parentNode){let n=1;for(let a=t.previousSibling;a;a=a.previousSibling)a.nodeName===t.nodeName&&n++;let i=t.nodeType===Node.TEXT_NODE?"text()":t.nodeName.toLowerCase();e.unshift(i+"["+n+"]")}return"/"+e.join("/")}function fe(o){return{startContainer:ue(o.startContainer),startOffset:o.startOffset,endContainer:ue(o.endContainer),endOffset:o.endOffset}}function pe(o){let e=o.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Re(o,e){try{let t=JSON.parse(o),n=pe(t.startContainer),i=pe(t.endContainer);if(!n||!i)return;let a=document.createRange();if(a.setStart(n,t.startOffset),a.setEnd(i,t.endOffset),!a.collapsed&&(!e||a.toString().trim()===e))return a}catch{}}function Le(){let o=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],t="";for(;o.nextNode();){let n=o.currentNode;if(n.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){t+="\0";continue}n.nodeValue&&(e.push({node:n,offset:t.length}),t+=n.nodeValue)}return{text:t,nodes:e}}function he(){let o;return({rangeSelector:e,quote:t,rangeStart:n,rangeEnd:i})=>{if(e){let g=Re(e,t);if(g)return g}if(!t||!document.body)return;o??=Le();let{text:a,nodes:l}=o,m=a.indexOf(t);if(m<0||a.lastIndexOf(t)!==m)return;let b=!e&&n!=null&&i!=null&&n>=0&&n<i&&i<=t.length,A=m+(b?n:0),h=m+(b?i:t.length),d=l.findLast(g=>g.offset<=A),y=l.findLast(g=>g.offset<h);if(!d||!y)return;let C=document.createRange();return C.setStart(d.node,A-d.offset),C.setEnd(y.node,h-y.offset),C}}var ge=`:host {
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
`;var O=document.createElement("div"),q=O.attachShadow({mode:"closed"}),ve=new CSSStyleSheet;ve.replaceSync(ge);q.adoptedStyleSheets=[ve];O.style.setProperty("all","initial","important");O.style.setProperty("display","contents","important");var M=new Map,K=location.href,W,k,we,U,T,me=!1;function r(o,e,t,n){let i=document.createElement(o);return n&&(i.className=n),t&&(i.textContent=t),e.appendChild(i),i}function J(){if(O.isConnected||document.documentElement.appendChild(O),!me){me=!0;for(let[o,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let t=chrome.runtime.getURL("fonts/"+e+".woff2"),n=new FontFace(o,"url("+t+")",{weight:"200 800"});document.fonts.add(n),n.load().catch(()=>{})}}}function j(o,e,t,n){let i=r("a",o,e,n);return i.href=t,i.target="_blank",i.rel="noreferrer noopener",i}function G(o,e){J(),q.querySelector(".toast")?.remove();let t=r("div",q,o,"toast");t.setAttribute("role","status"),e&&j(t,`View in ${S} \u2197`,e),setTimeout(()=>t.remove(),5e3)}function ae(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...M.keys()))}function z(){window.clearInterval(we),U=void 0,k?.remove(),k=void 0,W?.remove(),W=void 0,T?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function Se(o){z(),J();let e=r("aside",q,"","panel");k=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",o);let t=r("header",e),n=r("div",t,"","brand"),i=r("img",n);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),n.append(S);let a=r("button",t,"\xD7","close");return a.setAttribute("aria-label","Close"),a.onclick=z,e}function re(o,e,t,n){let i=r("label",o),a=r("input",i);return a.name="destination",a.type="radio",a.checked=t,a.onchange=()=>{a.checked&&n()},r("span",i,e),a}async function Me(o){let e=o,t=K,n=Se(`Save a highlight to ${S}`),i=r("form",n);r("h2",i,"Highlight");let a=r("blockquote",i);r("p",i,"Select a different phrase on the page to change the highlight.");let l=r("label",i,"Add a note"),m=r("textarea",l);m.maxLength=1e4,m.rows=2,m.placeholder="What stood out?";let b=r("fieldset",i);r("legend",b,"Save to"),b.hidden=!0;let A=r("label",i,"Collection"),h=r("select",A);A.hidden=!0;let d=r("p",i);d.setAttribute("role","alert"),d.hidden=!0;let y=r("footer",i),C=r("small",y,"Checking your library\u2026"),g=r("button",y,"Save highlight");g.disabled=!0;let I=!1,v,p=c=>{d.hidden=!1,d.textContent=c};U=c=>{if(I)return;e=c,a.textContent=c.toString().trim();let x=c.getBoundingClientRect();n.classList.toggle("left",x.left+x.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(c))},U(e),window.getSelection()?.removeAllRanges(),m.focus({preventScroll:!0});function P(){C.textContent="Sign in, then reopen the highlight.",g.hidden=!0,j(y,"Sign in \u2197",B,"action")}let N=await D({type:"prepare",url:t});if(k!==n)return;if(N.login)return P();if(N.error){C.textContent="",p(N.error);return}let{personal:E,discussions:X,choices:H}=N.data;(E||X.length)&&$(t),E||ce(h,H,C);let f=c=>{v=c,A.hidden=!!v,v?C.textContent=v.audience:h.dispatchEvent(new Event("change"))};if(X.length){b.hidden=!1,re(b,"My library",!0,()=>f(E));for(let c of X){let x=re(b,"Shared by "+(c.owner??"a reader")+(c.canComment?"":" \xB7 View only"),!1,()=>f(c));x.disabled=!c.canComment}}f(E),g.disabled=!1,i.onsubmit=async c=>{if(c.preventDefault(),I)return;if(location.href!==t||e.toString().trim()!==a.textContent){p("This page changed. Select the passage again.");return}I=m.disabled=h.disabled=b.disabled=g.disabled=!0,d.hidden=!0,g.textContent="Saving\u2026";let x=m.value.trim(),_=fe(e),R=await D({type:"highlight",url:t,title:document.title,quote:a.textContent,text:x,range:_,collectionId:!v&&h.value?h.value:null,linkId:v?.id,shared:v?.shared??!!H.find(V=>V.id===h.value)?.shared});if(I=m.disabled=h.disabled=b.disabled=g.disabled=!1,g.textContent="Save highlight",R.login)return P();if(R.error)return p(R.error);k===n&&z(),location.href===t&&(M.set(e,{text:x,quote:a.textContent,id:R.data.focus,linkId:R.data.id,author:R.data.author,owner:v&&v!==E?v.owner??"a reader":null}),ae(),G("Highlight saved",Y(R.data)))}}async function ke(o,e=0,t=new Map){let n=o[e];if(!n)return;let i=K,a=Se("Highlight discussion"),l=r("form",a),m={linkId:n.linkId,focus:n.id,url:i};if(r("h2",l,"Highlight discussion"),o.length>1){let s=r("fieldset",l);r("legend",s,"Overlapping highlights ("+o.length+")"),o.forEach((u,w)=>re(s,(u.owner?"Shared by "+u.owner:"My library")+" \xB7 "+(u.text||u.quote||"Highlight").slice(0,60),w===e,()=>void ke(o,w,t)))}r("blockquote",l,n.quote??"Saved selection");let b=j(l,`Open discussion in ${S} \u2197`,Y({id:n.linkId,focus:n.id})),A=l.querySelector("input:checked");A?A.focus():b.focus({preventScroll:!0});let h=r("p",l,"Loading discussion\u2026","thread-status");h.setAttribute("role","status");let d=r("div",l,"","thread");d.setAttribute("role","log");let y=r("div",l,"","reply-target");y.hidden=!0;let C=r("span",y),g=r("button",y,"\xD7","close");g.type="button",g.setAttribute("aria-label","Reply to the highlight instead");let I=r("label",l),v=r("span",I,"Reply to this highlight"),p=r("textarea",I);p.maxLength=1e4,p.rows=2,p.placeholder="Write a reply\u2026",p.value=t.get(n.id)?.text??"";let P=r("label",l,"","review"),N=r("input",P);N.type="checkbox",P.append(" This article is now shared. Allow invited readers to see this draft.");let E=r("footer",l),X=r("small",E),H=r("button",E,"Send reply");H.disabled=I.hidden=E.hidden=P.hidden=!0;let f,c=t.get(n.id)?.parentId,x=!1,_=()=>{if(!f)return;let s=f.shared&&t.get(n.id)?.startedPrivate;s||(N.checked=!1),P.hidden=!s||!f.canComment,I.hidden=E.hidden=!f.canComment&&!p.value,H.disabled=x||!f.canComment||!p.value.trim()||!!s&&!N.checked,X.textContent=f.canComment?f.audience:"You have view-only access."};N.onchange=_;let R=()=>{f&&(p.value?t.set(n.id,{text:p.value,parentId:c,startedPrivate:!f.shared||!!t.get(n.id)?.startedPrivate}):t.delete(n.id),_())};p.oninput=R;function V(){let s=f?.comments.find(u=>u.id===c);y.hidden=!s,v.textContent=s?"Your reply":"Reply to this highlight",C.textContent=s?"Replying to "+(s.name??"Reader")+" \xB7 "+s.text:""}function se(s){x||(c=s,V(),R(),p.focus())}g.onclick=()=>se(),p.onkeydown=s=>{s.key==="Enter"&&(s.metaKey||s.ctrlKey)&&(s.preventDefault(),l.requestSubmit())};let Q=!1;async function Z(){if(Q||x||i!==location.href)return;Q=!0;let s=await D({type:"thread",...m});if(Q=!1,k!==a||i!==location.href||x)return;if(s.login||s.changed){z(),G(s.error??`Sign in to ${S} to view this discussion.`,B),$(i);return}if(s.error){h.hidden=!1,h.textContent=s.error;return}let u=s.data;d.classList.toggle("can-reply",u.canComment&&u.shared);let w=f?.comments??[],ee=w.every((te,ne)=>te.id===u.comments[ne]?.id);if(!ee||w.length!==u.comments.length){let te=!f||d.scrollHeight-d.clientHeight-d.scrollTop<12;ee||d.replaceChildren();let ne=new Map(u.comments.map(L=>[L.id,L]));for(let L of u.comments.slice(ee?w.length:0)){let oe=r("div",d,"","byline"),le=L.name??"Reader",Ee=j(oe,le+" \u2197",Y({id:m.linkId,focus:L.id}));Ee.title=`Open this comment in ${S}`;let de=L.parentId&&L.parentId!==m.focus&&ne.get(L.parentId);de&&r("span",oe,"to "+(de.name??"Reader"));let ie=r("button",oe,"Reply");ie.type="button",ie.setAttribute("aria-label","Reply to "+le),ie.onclick=()=>se(L.id),r("p",d,L.text)}te&&(d.scrollTop=d.scrollHeight)}f=u,V(),h.hidden=u.canComment||!!p.value,h.textContent="You have view-only access.",_()}we=window.setInterval(()=>{document.visibilityState==="visible"&&Z()},15e3),await Z(),l.onsubmit=async s=>{if(s.preventDefault(),H.disabled||!f||i!==location.href)return;x=H.disabled=p.disabled=!0;let u=l.querySelector("fieldset");u&&(u.disabled=!0),H.textContent="Sending\u2026";let w=await D({type:"reply",text:p.value.trim(),parentId:c,shared:f.shared,...m});if(!(k!==a||i!==location.href)){if(w.login||w.error){h.hidden=!1,h.textContent=w.error??`Sign in to ${S} to reply.`,x=p.disabled=!1,u&&(u.disabled=!1),H.textContent="Send reply",_(),w.changed&&Z();return}z(),G("Reply sent",Y(w.data))}}}function xe(o,e){return Array.from(o.getClientRects()).some(t=>e.clientX>=t.left&&e.clientX<=t.right&&e.clientY>=t.top&&e.clientY<=t.bottom)}function Ce(o,e,t){let n=Math.min(t,innerHeight-o.offsetHeight-8);o.style.left=Math.max(8,Math.min(e,innerWidth-o.offsetWidth-8))+"px",o.style.top=Math.max(8,n)+"px"}function be(o){if(!o.isTrusted||o.target===O)return;W?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let t=e.getRangeAt(0).cloneRange();if(t.commonAncestorContainer.getRootNode()!==document||t.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!t.toString().trim())return;if(t.toString().length>2e4){G("Choose a passage shorter than 20,000 characters.");return}if(U)return U(t);let n=t.getBoundingClientRect();J();let i=r("button",q,"Highlight","tool");W=i;let a=o instanceof MouseEvent?o.clientX:n.left;Ce(i,a-i.offsetWidth/2,n.top>54?n.top-48:n.bottom+8),i.onmousedown=l=>l.preventDefault(),i.onclick=()=>void Me(t),o instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var ye=0;async function $(o){let e=++ye,t=await D({type:"restore",url:o});if(location.href!==o||e!==ye||!t.data&&!t.login)return;M.clear(),T?.remove();let n=he();for(let i of t.data??[]){let a=n(i);a&&M.set(a,{...i,quote:a.toString().trim()})}ae()}function F(){location.href!==K&&(K=location.href,z(),M.clear(),ae(),$(K))}if(location.origin==="http://localhost:3000"){let o=e=>{if(!e.isTrusted||e.button>1||!(e.target instanceof Element))return;let t=e.target.closest("a[data-knotion-original]");t&&D({type:"original",url:t.href})};document.addEventListener("click",o,!0),document.addEventListener("auxclick",o,!0)}else{chrome.runtime.onMessage.addListener((e,t)=>{t.id===chrome.runtime.id&&e.type==="show-highlights"&&e.url===location.href&&(F(),$(K))}),window.addEventListener("focus",()=>{M.size&&!k&&$(location.href)}),document.addEventListener("mouseup",e=>{F(),be(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&z(),e.key==="Shift"&&!k&&be(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])q.addEventListener(e,t=>{e==="keydown"&&t.key==="Escape"&&z(),t.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==O&&W?.remove()}),window.addEventListener("scroll",()=>{W?.remove(),T?.remove()},!0);let o;document.addEventListener("click",e=>{if(!e.isTrusted||!M.size||k||e.target===O||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let t=[...M].filter(([n])=>xe(n,e)).map(([,n])=>n);t.length&&ke(t)}),document.addEventListener("mousemove",e=>{if(!(!M.size||k)){for(let[t,n]of M)if(xe(t,e)){if(o===t&&T?.isConnected)return;o=t,T?.remove(),J(),T=r("div",q,void 0,"tooltip");let i=(n.author.name??"Reader")+" \xB7 Click to discuss";r("strong",T,i),n.text&&r("p",T,n.text),Ce(T,e.clientX+10,e.clientY+18);return}T?.remove()}}),window.addEventListener("popstate",F),window.addEventListener("hashchange",F),window.navigation?.addEventListener("navigatesuccess",F),$(K)}})();
