"use strict";(()=>{var A="HighlightClub";var We=new Set("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid".split(" "));function $e(n){let e=(n.split("=")[0]??"").toLowerCase();return e.startsWith("utm_")||We.has(e)}function ke(n){let e=new URL(n);return e.search=e.search.slice(1).split("&").filter(t=>t&&!$e(t)).join("&"),/^#!?\//.test(e.hash)||(e.hash=""),e.href}async function H(n){try{let e=await chrome.runtime.sendMessage(n);if(e.error==="login")return{login:!0};if(["changed","duplicate"].includes(e.error))return{changed:!0,error:`This link changed. Reopen ${A} to check who can see it.`};if(e.error==="invalid")return{error:"Open a web page to save it."};if(!e.error)return e}catch{}return{error:`Couldn\u2019t reach ${A}. Check your connection and try again.`}}var ie="http://localhost:3000/dashboard";function Q({id:n,focus:e}){return ie+"/"+encodeURIComponent(n)+(e?"?focus="+encodeURIComponent(e):"")}function Se(n,e,t){n.replaceChildren(new Option("No collection",""));for(let o of e){let i=o.name+(o.shared?" \xB7 Shared":" \xB7 Private");n.add(new Option(i,o.id))}n.onchange=()=>{let o=e.find(i=>i.id===n.value);t.textContent=o?.shared?"Shared with "+o.name:"Only you"},n.onchange()}var Ye=["a[href]","button","input:not([type=hidden])","select","textarea","summary","label","iframe","embed","object","audio[controls]","video[controls]","[contenteditable]:not([contenteditable=false])","[tabindex]:not([tabindex='-1'])",..."button link checkbox radio switch slider tab menuitem option combobox textbox searchbox spinbutton scrollbar".split(" ").map(n=>"[role="+n+"]")].join(),Ee=n=>n.width>innerWidth/2&&n.height>innerHeight/2;function Ce(n,e=[]){for(let t of n.querySelectorAll("*")){if(t.shadowRoot&&Ce(t.shadowRoot,e),!t.matches(Ye))continue;let o=[...t.getClientRects()].filter(i=>i.width>0&&i.height>0&&i.bottom>0&&i.top<innerHeight&&!Ee(i));o.length&&t.checkVisibility({checkVisibilityCSS:!0})&&e.push(...o)}return e}function Re(n,e,t){let o=document.createElement("img");o.alt="";let i=document.createElement("span"),d=document.createElement("b");e.append(o,i,d),e.className="marker",e.type="button",e.title="Drag or use the arrow keys to move";let h={right:!0,top:.5},c,a,g=!1,b=()=>Math.max(1,innerHeight-e.offsetHeight-2*8),L=s=>s?document.documentElement.clientWidth-e.offsetWidth-8:8;function T(){let s=Ce(document),p=e.offsetWidth,l=e.offsetHeight,x=(y,w)=>{let S=L(y);return s.some(C=>C.left<S+p+4&&C.right>S-4&&C.top<w+l+4&&C.bottom>w-4)?!1:[[S+p/2,w+l/2],[S,w],[S+p,w],[S,w+l],[S+p,w+l]].every(([C=0,j=0])=>{let _=document.elementsFromPoint(C,j).find(oe=>oe!==n);return!_||getComputedStyle(_).cursor!=="pointer"||Ee(_.getBoundingClientRect())})};return(y,w,S=[1,-1])=>{for(let C=0;C<=innerHeight;C+=8)for(let j of S){let _=w+j*C;if(_>=8&&_<=8+b()&&x(y,_))return{right:y,y:_}}}}function k(s){c=s,e.style.visibility=s?"visible":"hidden",s&&(e.style.left=s.right?"auto":"8px",e.style.right=s.right?"8px":"auto",e.style.top=s.y+"px")}function f(s=!0){if(e.parentNode&&!n.isConnected&&document.documentElement.appendChild(n),!e.isConnected||a?.moved)return;let p=T(),l=s&&c&&p(c.right,c.y,[0]),x=8+h.top*b();k(l||p(h.right,x)||p(!h.right,x))}function P(s){h={right:s.right,top:(s.y-8)/b()},t.move(h)}let E,z=s=>()=>{E??=window.setTimeout(()=>{E=void 0,document.visibilityState==="visible"&&f()},s)},D=z(150),G=new MutationObserver(z(1e3));function v(){G.observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["class","style","hidden","open"]}),window.addEventListener("scroll",D,{capture:!0,passive:!0}),window.addEventListener("resize",D)}function K(){G.disconnect(),window.removeEventListener("scroll",D,{capture:!0}),window.removeEventListener("resize",D),window.clearTimeout(E),E=void 0,a=void 0,c=void 0,e.remove()}return e.onpointerdown=s=>{s.button===0&&(g=!1,a={x:s.clientX,y:s.clientY,moved:!1},e.setPointerCapture(s.pointerId))},e.onpointermove=s=>{a&&(Math.hypot(s.clientX-a.x,s.clientY-a.y)>4&&(a.moved=!0),a.moved&&(e.style.right="auto",e.style.left=s.clientX-e.offsetWidth/2+"px",e.style.top=s.clientY-e.offsetHeight/2+"px"))},e.onpointerup=s=>{if(g=!!a?.moved,a=void 0,!g)return;let p=s.clientY-e.offsetHeight/2;P({right:s.clientX>innerWidth/2,y:Math.min(8+b(),Math.max(8,p))}),f(!1)},e.onpointercancel=()=>{a=void 0,f(!1)},e.onclick=()=>{g?g=!1:t.open()},e.onkeydown=s=>{if(g=!1,!c||s.altKey||s.ctrlKey||s.metaKey||s.shiftKey)return;let p=T(),l;if(s.key==="ArrowUp")l=p(c.right,c.y-24,[-1]);else if(s.key==="ArrowDown")l=p(c.right,c.y+24,[1]);else if(s.key==="ArrowLeft")l=p(!1,c.y);else if(s.key==="ArrowRight")l=p(!0,c.y);else return;s.preventDefault(),l&&(k(l),P(l))},{remove:K,focus:()=>e.focus({preventScroll:!0}),show(s,{comments:p,unread:l},x){let y=!x||x.right===h.right&&x.top===h.top;x&&(h=x),i.textContent=String(p),d.textContent=l>99?"99+":String(l),d.hidden=!l,e.setAttribute("aria-label",`${p} ${p===1?"comment":"comments"}`+(l?`, ${l} unread`:"")+". Open discussions on this page"),e.isConnected||(o.src=chrome.runtime.getURL("icons/icon48.png"),s.insertBefore(e,s.firstChild),v()),f(y)}}}function Le(n){let e=[];for(let t=n;t&&t!==document;t=t.parentNode){let o=1;for(let d=t.previousSibling;d;d=d.previousSibling)d.nodeName===t.nodeName&&o++;let i=t.nodeType===Node.TEXT_NODE?"text()":t.nodeName.toLowerCase();e.unshift(i+"["+o+"]")}return"/"+e.join("/")}function Me(n){return{startContainer:Le(n.startContainer),startOffset:n.startOffset,endContainer:Le(n.endContainer),endOffset:n.endOffset}}function Te(n){let e=n.replace(/^\/+/,"/").replaceAll("/#text[","/text()[");return/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(e)?document.evaluate(e,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue:null}function Xe(n,e){try{let t=JSON.parse(n),o=Te(t.startContainer),i=Te(t.endContainer);if(!o||!i)return;let d=document.createRange();if(d.setStart(o,t.startOffset),d.setEnd(i,t.endOffset),!d.collapsed&&(!e||d.toString().trim()===e))return d}catch{}}function Fe(){let n=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),e=[],t="";for(;n.nextNode();){let o=n.currentNode;if(o.parentElement?.closest("script,style,noscript,textarea,[contenteditable],[hidden]")){t+="\0";continue}o.nodeValue&&(e.push({node:o,offset:t.length}),t+=o.nodeValue)}return{text:t,nodes:e}}function Ae(){let n;return({rangeSelector:e,quote:t,rangeStart:o,rangeEnd:i})=>{if(e){let f=Xe(e,t);if(f)return f}if(!t||!document.body)return;n??=Fe();let{text:d,nodes:h}=n,c=d.indexOf(t);if(c<0||d.lastIndexOf(t)!==c)return;let a=!e&&o!=null&&i!=null&&o>=0&&o<i&&i<=t.length,g=c+(a?o:0),b=c+(a?i:t.length),L=h.findLast(f=>f.offset<=g),T=h.findLast(f=>f.offset<b);if(!L||!T)return;let k=document.createRange();return k.setStart(L.node,g-L.offset),k.setEnd(T.node,b-T.offset),k}}var Pe=`:host {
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
`;var X=document.createElement("div"),F=X.attachShadow({mode:"closed"}),Ie=new CSSStyleSheet;Ie.replaceSync(Pe);F.adoptedStyleSheets=[Ie];X.style.setProperty("all","initial","important");X.style.setProperty("display","contents","important");var $=new Map,N=()=>ke(location.href),V=N(),Z,re=!1,ae=!1,J,R,Ne,ee,I,De=!1;function r(n,e,t,o){let i=document.createElement(n);return o&&(i.className=o),t&&(i.textContent=t),e.appendChild(i),i}function ne(){if(X.isConnected||document.documentElement.appendChild(X),!De){De=!0;for(let[n,e]of[["KnotionSans","dm-sans"],["KnotionSerif","newsreader"]]){let t=chrome.runtime.getURL("fonts/"+e+".woff2"),o=new FontFace(n,"url("+t+")",{weight:"200 800"});document.fonts.add(o),o.load().catch(()=>{})}}}function se(n,e,t,o){let i=r("a",n,e,o);return i.href=t,i.target="_blank",i.rel="noreferrer noopener",i}function U(n,e){ne(),F.querySelector(".toast")?.remove();let t=r("div",F,n,"toast");t.setAttribute("role","status"),e&&se(t,`View in ${A} \u2197`,e),setTimeout(()=>t.remove(),5e3)}function me(){"highlights"in CSS&&CSS.highlights.set("knotion-passages",new Highlight(...$.keys()))}var te=Re(X,document.createElement("button"),{open:()=>void ze(),move:n=>void H({type:"marker",url:location.href,place:n})});function O(){window.clearInterval(Ne),ee=void 0,Z=void 0,re=ae=!1,R?.remove(),R=void 0,J?.remove(),J=void 0,I?.remove(),"highlights"in CSS&&CSS.highlights.delete("knotion-selection")}function Oe(){let n=ae;O(),n&&te.focus()}function be(n){O(),ne();let e=r("aside",F,"","panel");R=e,e.setAttribute("role","dialog"),e.setAttribute("aria-label",n);let t=r("header",e),o=r("div",t,"","brand"),i=r("img",o);i.alt="",i.src=chrome.runtime.getURL("icons/icon48.png"),o.append(A);let d=r("button",t,"\xD7","close");return d.setAttribute("aria-label","Close"),d.onclick=Oe,e}function he(n,e,t,o){let i=r("label",n),d=r("input",i);return d.name="destination",d.type="radio",d.checked=t,d.onchange=()=>{d.checked&&o()},r("span",i,e),d}async function je(n){let e=n,t=V,o=be(`Save a highlight to ${A}`),i=r("form",o);r("h2",i,"Highlight");let d=r("blockquote",i);r("p",i,"Select a different phrase on the page to change the highlight.");let h=r("label",i,"Add a note"),c=r("textarea",h);c.maxLength=1e4,c.rows=2,c.placeholder="What stood out?";let a=r("fieldset",i);r("legend",a,"Save to"),a.hidden=!0;let g=r("label",i,"Collection"),b=r("select",g);g.hidden=!0;let L=r("p",i);L.setAttribute("role","alert"),L.hidden=!0;let T=r("footer",i),k=r("small",T,"Checking your library\u2026"),f=r("button",T,"Save highlight");f.disabled=!0;let P=!1,E,z=l=>{L.hidden=!1,L.textContent=l};ee=l=>{if(P)return;e=l,d.textContent=l.toString().trim();let x=l.getBoundingClientRect();o.classList.toggle("left",x.left+x.width/2>window.innerWidth*.58),"highlights"in CSS&&CSS.highlights.set("knotion-selection",new Highlight(l))},ee(e),window.getSelection()?.removeAllRanges(),c.focus({preventScroll:!0});function D(){k.textContent="Sign in, then reopen the highlight.",f.hidden=!0,se(T,"Sign in \u2197",ie,"action")}let G=await H({type:"prepare",url:location.href});if(R!==o)return;if(G.login)return D();if(G.error){k.textContent="",z(G.error);return}let{personal:v,discussions:K,choices:s}=G.data;(v||K.length)&&Y(),v||Se(b,s,k);let p=l=>{E=l,g.hidden=!!E,E?k.textContent=E.audience:b.dispatchEvent(new Event("change"))};if(K.length){a.hidden=!1,he(a,"My library",!0,()=>p(v));for(let l of K){let x=he(a,"Shared by "+(l.owner??"a reader")+(l.canComment?"":" \xB7 View only"),!1,()=>p(l));x.disabled=!l.canComment}}p(v),f.disabled=!1,i.onsubmit=async l=>{if(l.preventDefault(),P)return;if(N()!==t||e.toString().trim()!==d.textContent){z("This page changed. Select the passage again.");return}P=c.disabled=b.disabled=a.disabled=f.disabled=!0,L.hidden=!0,f.textContent="Saving\u2026";let x=c.value.trim(),y=Me(e),w=await H({type:"highlight",url:location.href,title:document.title,quote:d.textContent,text:x,range:y,collectionId:!E&&b.value?b.value:null,linkId:E?.id,shared:E?.shared??!!s.find(S=>S.id===b.value)?.shared});if(P=c.disabled=b.disabled=a.disabled=f.disabled=!1,f.textContent="Save highlight",w.login)return D();if(w.error)return z(w.error);R===o&&O(),N()===t&&($.set(e,{text:x,quote:d.textContent,id:w.data.focus,linkId:w.data.id,author:w.data.author,owner:E&&E!==v?E.owner??"a reader":null}),me(),U("Highlight saved",Q(w.data)),Y())}}function Be(n,e){return n+" "+e+(n===1?"":"s")}async function ze(){let n=V,e=be("Discussions on this page");ae=re=!0;let t=r("div",e,"","discussions"),o=r("h2",t,"Discussions on this page");o.tabIndex=-1,o.focus({preventScroll:!0});let i=r("p",t,"Loading discussions\u2026","thread-status");i.setAttribute("role","status");let d=await H({type:"discussions",url:location.href});if(R!==e||n!==N())return;if(d.login||d.error){i.textContent=d.error??`Sign in to ${A} to view discussions.`;return}let h=d.data;Z=h.map(a=>a.linkId),h.length?i.remove():i.textContent="No discussions yet. Select a passage on the page to start one.";for(let a of h){let g=r("button",t,"","thread-item"),b=a.author.name??"Reader";a.note?r("span",g,a.text||"Page note"):r("q",g,a.quote??"Saved selection"),r("small",g,[a.note?"Page note by "+b:b,a.owner&&"Shared by "+a.owner,Be(a.comments,"comment")].filter(Boolean).join(" \xB7 ")),a.unread&&r("b",g,a.unread+" unread"),g.onclick=()=>{xe([a]),ae=!0}}let c=r("footer",t,"","hide-marker");for(let[a,g]of[["Hide on this site",{site:!0}],["Hide on all sites",{everywhere:!0}]])r("button",c,a,"quiet").onclick=async()=>{let b=await H({type:"marker",url:location.href,hide:g});if(b.error)return U(b.error);te.remove(),R===e&&O(),U("Marker hidden. Use the toolbar button to show it again.")}}async function xe(n,e=0,t=new Map){let o=n[e];if(!o)return;let i=V,d=o.note?"page note":"highlight",h=o.note?"Page note":"Highlight discussion",c=be(h);Z=n.map(u=>u.linkId);let a=r("form",c),g={linkId:o.linkId,focus:o.id},b=new Set;if(r("h2",a,h),n.length>1){let u=r("fieldset",a);r("legend",u,"Overlapping highlights ("+n.length+")"),n.forEach((m,M)=>he(u,(m.owner?"Shared by "+m.owner:"My library")+" \xB7 "+(m.text||m.quote||"Highlight").slice(0,60),M===e,()=>void xe(n,M,t)))}o.note||r("blockquote",a,o.quote??"Saved selection");let L=se(a,`Open discussion in ${A} \u2197`,Q({id:o.linkId,focus:o.id})),T=a.querySelector("input:checked");T?T.focus():L.focus({preventScroll:!0});let k=r("p",a,"Loading discussion\u2026","thread-status");k.setAttribute("role","status");let f=r("div",a,"","thread");f.setAttribute("role","log");let P=r("div",a,"","reply-target");P.hidden=!0;let E=r("span",P),z=r("button",P,"\xD7","close");z.type="button",z.setAttribute("aria-label","Reply to the "+d+" instead");let D=r("label",a),G=r("span",D,"Reply to this "+d),v=r("textarea",D);v.maxLength=1e4,v.rows=2,v.placeholder="Write a reply\u2026",v.value=t.get(o.id)?.text??"";let K=r("label",a,"","review"),s=r("input",K);s.type="checkbox",K.append(" This article is now shared. Allow invited readers to see this draft.");let p=r("footer",a),l=r("small",p),x=r("button",p,"Send reply");x.disabled=D.hidden=p.hidden=K.hidden=!0;let y,w=t.get(o.id)?.parentId,S=!1,C=()=>{if(!y)return;let u=y.shared&&t.get(o.id)?.startedPrivate;u||(s.checked=!1),K.hidden=!u||!y.canComment,D.hidden=p.hidden=!y.canComment&&!v.value,x.disabled=S||!y.canComment||!v.value.trim()||!!u&&!s.checked,l.textContent=y.canComment?y.audience:"You have view-only access."};s.onchange=C;let j=()=>{y&&(v.value?t.set(o.id,{text:v.value,parentId:w,startedPrivate:!y.shared||!!t.get(o.id)?.startedPrivate}):t.delete(o.id),C())};v.oninput=j;function _(){let u=y?.comments.find(m=>m.id===w);P.hidden=!u,G.textContent=u?"Your reply":"Reply to this "+d,E.textContent=u?"Replying to "+(u.name??"Reader")+" \xB7 "+u.text:""}function oe(u){S||(w=u,_(),j(),v.focus())}z.onclick=()=>oe(),v.onkeydown=u=>{u.key==="Enter"&&(u.metaKey||u.ctrlKey)&&(u.preventDefault(),a.requestSubmit())};let de=!1;async function le(){if(de||S||i!==N())return;de=!0;let u=await H({type:"thread",url:location.href,...g});if(de=!1,R!==c||i!==N()||S)return;if(u.login||u.changed){O(),U(u.error??`Sign in to ${A} to view this discussion.`,ie),Y();return}if(u.error){k.hidden=!1,k.textContent=u.error;return}let m=u.data;f.classList.toggle("can-reply",m.canComment&&m.shared);let M=y?.comments??[],W=M.every((ce,ue)=>ce.id===m.comments[ue]?.id);if(!W||M.length!==m.comments.length){let ce=!y||f.scrollHeight-f.clientHeight-f.scrollTop<12;W||f.replaceChildren();let ue=new Map(m.comments.map(q=>[q.id,q]));for(let q of m.comments.slice(W?M.length:0)){let fe=r("div",f,"","byline"),ve=q.name??"Reader",Ge=se(fe,ve+" \u2197",Q({id:g.linkId,focus:q.id}));Ge.title=`Open this comment in ${A}`;let we=q.parentId&&q.parentId!==g.focus&&ue.get(q.parentId);we&&r("span",fe,"to "+(we.name??"Reader"));let pe=r("button",fe,"Reply");pe.type="button",pe.setAttribute("aria-label","Reply to "+ve),pe.onclick=()=>oe(q.id),r("p",f,q.text)}ce&&(f.scrollTop=f.scrollHeight)}y=m,_(),k.hidden=m.canComment||!!v.value,k.textContent="You have view-only access.",C(),qe(m)}async function qe(u){if(document.visibilityState!=="visible")return;let m=u.unread.filter(W=>!b.has(W));if(!m.length)return;for(let W of m)b.add(W);if((await H({type:"read",url:location.href,commentIds:m})).data)Y();else for(let W of m)b.delete(W)}Ne=window.setInterval(()=>{document.visibilityState==="visible"&&le()},15e3),await le(),a.onsubmit=async u=>{if(u.preventDefault(),x.disabled||!y||i!==N())return;S=x.disabled=v.disabled=!0;let m=a.querySelector("fieldset");m&&(m.disabled=!0),x.textContent="Sending\u2026";let M=await H({type:"reply",text:v.value.trim(),parentId:w,shared:y.shared,url:location.href,...g});if(!(R!==c||i!==N())){if(M.login||M.error){k.hidden=!1,k.textContent=M.error??`Sign in to ${A} to reply.`,S=v.disabled=!1,m&&(m.disabled=!1),x.textContent="Send reply",C(),M.changed&&le();return}O(),U("Reply sent",Q(M.data)),Y()}}}function He(n,e){return Array.from(n.getClientRects()).some(t=>e.clientX>=t.left&&e.clientX<=t.right&&e.clientY>=t.top&&e.clientY<=t.bottom)}function Ke(n,e,t){let o=Math.min(t,innerHeight-n.offsetHeight-8);n.style.left=Math.max(8,Math.min(e,innerWidth-n.offsetWidth-8))+"px",n.style.top=Math.max(8,o)+"px"}function _e(n){if(!n.isTrusted||n.target===X)return;J?.remove();let e=window.getSelection();if(!e?.rangeCount||e.isCollapsed||document.activeElement?.matches("textarea,input,select,[contenteditable]"))return;let t=e.getRangeAt(0).cloneRange();if(t.commonAncestorContainer.getRootNode()!==document||t.startContainer.parentElement?.closest("textarea,input,select,[contenteditable]")||!t.toString().trim())return;if(t.toString().length>2e4){U("Choose a passage shorter than 20,000 characters.");return}if(ee)return ee(t);let o=t.getBoundingClientRect();ne();let i=r("button",F,"Highlight","tool");J=i;let d=n instanceof MouseEvent?n.clientX:o.left;Ke(i,d-i.offsetWidth/2,o.top>54?o.top-48:o.bottom+8),i.onmousedown=h=>h.preventDefault(),i.onclick=()=>void je(t),n instanceof KeyboardEvent&&i.focus({preventScroll:!0})}var ge=0;function ye(){ge++,$.clear(),me(),I?.remove(),te.remove()}async function Y(){let n=++ge,e=V,t=await H({type:"restore",url:location.href});if(N()!==e||n!==ge||t.error)return;let o=t.data,i=Z?.some(h=>!o?.links.includes(h));if(!o){ye(),(Z||re)&&O();return}$.clear(),I?.remove();let d=Ae();for(let h of o.marks){let c=d(h);c&&$.set(c,{...h,quote:c.toString().trim()})}me(),o.settings.everywhere||o.settings.site?te.remove():(ne(),te.show(F,o,o.settings.place)),i&&(re?ze():O())}function B(){N()!==V&&(V=N(),O(),ye(),Y())}if(location.origin==="http://localhost:3000"){let n=()=>void H({type:"sync",url:location.href});n(),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&n()});let e=t=>{if(!t.isTrusted||t.button>1||!(t.target instanceof Element))return;let o=t.target.closest("a[data-knotion-original]");o&&H({type:"original",url:o.href})};document.addEventListener("click",e,!0),document.addEventListener("auxclick",e,!0)}else{chrome.runtime.onMessage.addListener((e,t)=>{t.id!==chrome.runtime.id||e.type!=="synced"||(e.switched&&(R&&U(`Your ${A} account changed.`),O(),ye()),B(),Y())}),window.addEventListener("focus",()=>{R||Y()}),document.addEventListener("mouseup",e=>{B(),_e(e)}),document.addEventListener("keyup",e=>{e.key==="Escape"&&O(),e.key==="Shift"&&!R&&_e(e)});for(let e of["keydown","keyup","keypress","beforeinput","input"])F.addEventListener(e,t=>{e==="keydown"&&t.key==="Escape"&&Oe(),t.stopPropagation()});document.addEventListener("mousedown",e=>{e.target!==X&&J?.remove()}),window.addEventListener("scroll",()=>{J?.remove(),I?.remove()},!0);let n;document.addEventListener("click",e=>{if(!e.isTrusted||!$.size||R||e.target===X||!window.getSelection()?.isCollapsed||e.defaultPrevented||e.target instanceof Element&&e.target.closest("a,button,input,textarea,select,[contenteditable],[role=button]"))return;let t=[...$].filter(([o])=>He(o,e)).map(([,o])=>o);t.length&&xe(t)}),document.addEventListener("mousemove",e=>{if(!(!$.size||R)){for(let[t,o]of $)if(He(t,e)){if(n===t&&I?.isConnected)return;n=t,I?.remove(),ne(),I=r("div",F,void 0,"tooltip");let i=(o.author.name??"Reader")+" \xB7 Click to discuss";r("strong",I,i),o.text&&r("p",I,o.text),Ke(I,e.clientX+10,e.clientY+18);return}I?.remove()}}),window.addEventListener("popstate",B),window.addEventListener("hashchange",B),window.navigation?.addEventListener("navigatesuccess",B),window.navigation?.addEventListener("currententrychange",B),Y()}})();
