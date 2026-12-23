(function(){"use strict";/\/index\.html/.test(location.pathname)&&history.replaceState(null,"",location.pathname.replace(/index\.html$/,"")+location.search+location.hash);var psLang=(document.documentElement.lang||"").toLowerCase().indexOf("hi")===0||/^\/hi\//.test(location.pathname)?"hi":(document.documentElement.lang||"").toLowerCase().indexOf("ur")===0||/^\/ur\//.test(location.pathname)?"ur":"en";var psMsgs={en:{copied:"Prompt copied. Paste it in ChatGPT or Gemini",copiedBtn:"Copied",copyfail:"Copy did not work. Select the prompt text and copy it.",noresults:"Nothing found",results:"Results"},hi:{copied:"प्रॉम्प्ट कॉपी हो गया। इसे ChatGPT या Gemini में पेस्ट करें",copiedBtn:"कॉपी हो गया",copyfail:"कॉपी नहीं हुआ। प्रॉम्प्ट का टेक्स्ट चुनकर कॉपी करें।",noresults:"कुछ नहीं मिला",results:"परिणाम"},ur:{copied:"پرامپٹ کاپی ہو گیا۔ اسے ChatGPT یا Gemini میں پیسٹ کریں",copiedBtn:"کاپی ہو گیا",copyfail:"کاپی نہیں ہوا۔ پرامپٹ کا متن منتخب کر کے کاپی کریں۔",noresults:"کچھ نہیں ملا",results:"نتائج"}};var n=psMsgs[psLang];try{var l=document.getElementById("ps-msg");if(l){var o=JSON.parse(l.textContent);for(var f in o)o[f]&&(n[f]=o[f])}}catch{}var y=document.getElementById("toast"),h=null;function m(e){y&&(y.textContent=e,y.classList.add("show"),clearTimeout(h),h=setTimeout(function(){y.classList.remove("show")},2200))}function v(e){try{return navigator.clipboard&&window.isSecureContext?navigator.clipboard.writeText(e).then(function(){return!0},function(){return s(e)}).catch(function(){return!1}):Promise.resolve(s(e))}catch(t){return Promise.resolve(!1)}}function s(e){var t=document.createElement("textarea");t.value=e,t.setAttribute("readonly",""),t.style.cssText="position:fixed;top:-1000px;opacity:0",document.body.appendChild(t),t.select();var r=!1;try{r=document.execCommand("copy")}catch{r=!1}return document.body.removeChild(t),r}document.querySelectorAll(".btn-copy").forEach(function(e){e.addEventListener("click",function(){var t=document.getElementById(e.getAttribute("data-copy-target"));if(!t){m(n.copyfail);return}v(t.textContent).then(function(r){if(!r){m(n.copyfail);return}var c=e.innerHTML;e.classList.add("copied"),e.textContent=n.copiedBtn||"Copied",m(n.copied),setTimeout(function(){e.classList.remove("copied"),e.innerHTML=c},1800)}).catch(function(){m(n.copyfail)})})});var I=/^\/hi\//.test(location.pathname)?"hi":/^\/ur\//.test(location.pathname)?"ur":"en",p=null,g=null;function C(){return p?Promise.resolve(p):g||(g=fetch("/search-index.json").then(function(e){return e.json()}).then(function(e){return p=e,p}).catch(function(){return p=[],p}),g)}function E(e){return(e||"").toLowerCase().replace(/[^\w\s\u0900-\u097F\u0600-\u06FF]+/g," ")}function w(e){var t=E(e).trim();if(!t)return[];var r=t.split(/\s+/);return(p||[]).filter(function(c){if(c.l!==I)return!1;var i=E(c.t+" "+c.k+" "+c.c);return r.every(function(u){return i.indexOf(u)!==-1})}).slice(0,8)}function b(e){var t=E(e).trim(),r=document.querySelectorAll(".post-card");if(!r.length)return-1;var c=0;return r.forEach(function(i){var u=!t||E(i.textContent).indexOf(t)!==-1;i.style.display=u?"":"none",u&&c++}),c}function A(e){var t=e.querySelector(".search-results");return t||(t=document.createElement("div"),t.className="search-results",t.setAttribute("role","listbox"),t.hidden=!0,e.appendChild(t),t)}function T(e,t,r){if(e.innerHTML="",!r.trim()){e.hidden=!0;return}if(t.length){var i=document.createElement("p");i.className="search-head",i.textContent=n.results,e.appendChild(i),t.forEach(function(u){var a=document.createElement("a");a.href=u.u,a.setAttribute("role","option");var d=document.createElement("span");d.className="search-cat",d.textContent=u.c,a.appendChild(document.createTextNode(u.t)),a.appendChild(d),e.appendChild(a)})}else{var c=document.createElement("p");c.className="search-empty",c.textContent=n.noresults+': "'+r.trim()+'"',e.appendChild(c)}e.hidden=!1}function N(e,t){if(!e||!t)return;var r=A(e),c=null,i=[];function u(){var a=t.value;C().then(function(){i=w(a),T(r,i,a)});var d=b(a);d===0&&a.trim()&&m(n.noresults)}t.addEventListener("input",function(){clearTimeout(c),c=setTimeout(u,140)}),t.addEventListener("focus",function(){C()}),e.addEventListener("submit",function(a){if(a.preventDefault(),i.length){location.href=i[0].u;return}C().then(function(){var d=w(t.value);d.length?location.href=d[0].u:T(r,d,t.value)})}),t.addEventListener("keydown",function(a){a.key==="Enter"&&i.length&&(a.preventDefault(),location.href=i[0].u),a.key==="Escape"&&(r.hidden=!0,t.blur())}),document.addEventListener("click",function(a){e.contains(a.target)||(r.hidden=!0)})}document.querySelectorAll("form[data-ps-search],form.hero-search,form.widget-search,form.footer-search-form").forEach(function(e){N(e,e.querySelector('input[type="search"]'))});try{var L=new URLSearchParams(location.search).get("q");if(L){var k=document.querySelector("form[data-ps-search] input,form.hero-search input,form.widget-search input,form.footer-search-form input");k&&(k.value=L),b(L);var q=document.getElementById("latest");q&&q.scrollIntoView({block:"start"})}}catch{}var S=document.getElementById("menu-toggle"),x=document.getElementById("main-nav");S&&x&&(S.addEventListener("click",function(){var e=x.classList.toggle("open");S.setAttribute("aria-expanded",e?"true":"false")}),x.querySelectorAll("a").forEach(function(e){e.addEventListener("click",function(){x.classList.remove("open")})}))})(),function(){var n=document.getElementById("cookie-note");if(n){var l="ps-cookie-ok";try{if(localStorage.getItem(l)){n.remove();return}}catch{}var o=n.querySelector("button");o&&o.addEventListener("click",function(){try{localStorage.setItem(l,"1")}catch{}n.remove()})}}(),function(){var n=document.querySelector(".main-navigation");if(!(!n||n.querySelector(".lang-switch"))){var l=location.pathname.replace(/index\.html$/,""),o=l.replace(/^\/(hi|ur)(\/|$)/,"/");o===""&&(o="/"),o.charAt(0)!=="/"&&(o="/"+o),o.slice(-1)!=="/"&&(o+="/");var f=[["en",o,"EN"],["hi","/hi"+o,"हिंदी"],["ur","/ur"+o,"اردو"]],y=/^\/hi\//.test(l)?"hi":/^\/ur\//.test(l)?"ur":"en",h=document.createElement("div");h.className="lang-switch",f.forEach(function(v){var s=document.createElement("a");s.href=v[1],s.hreflang=v[0],s.lang=v[0],s.textContent=v[2],v[0]===y&&(s.className="is-active"),h.appendChild(s)});var m=n.querySelector(".nav-cta");m?n.insertBefore(h,m):n.appendChild(h)}}();

/* Prompt Seen ad placements */
(function(){
"use strict";
if(/\/(privacy-policy|terms|disclaimer|contact)(\/|$)/i.test(location.pathname)) return;
function banner(container, options, src, done){
  window.atOptions=options;
  var s=document.createElement("script");
  s.src=src;s.async=false;s.setAttribute("data-cfasync","false");
  s.onload=done;s.onerror=done;
  container.appendChild(s);
}
var h=document.querySelector("h1"),top=null,box=null,native=null;
if(h){
  top=document.createElement("div");
  top.className="ps-ad ps-ad-leaderboard";
  top.setAttribute("aria-label","Advertisement");
  h.parentNode.insertBefore(top,h);
}
var intro=document.querySelector(".lead, .post-standfirst, .post-body > p.post-p, .prose > p");
if(intro){
  box=document.createElement("div");
  box.className="ps-ad ps-ad-rectangle";
  box.setAttribute("aria-label","Advertisement");
  intro.insertAdjacentElement("afterend",box);
  native=document.createElement("div");
  native.className="ps-ad ps-ad-native";
  native.id="container-28f7ba787f36783fbfa3409ff090a7f1";
  native.setAttribute("aria-label","Advertisement");
  box.insertAdjacentElement("afterend",native);
}
function loadRectangle(){
  if(!box)return;
  banner(box,{key:"82d046c8ab9c5f5fa48c78af5fa8a852",format:"iframe",height:250,width:300,params:{}},"https://bicea.org/22/82d046c8ab9c5f5fa48c78af5fa8a852",function(){});
  if(native){
    var ns=document.createElement("script");
    ns.src="https://bicea.org/21/28f7ba787f36783fbfa3409ff090a7f1";
    ns.async=true;ns.setAttribute("fetchpriority","high");ns.setAttribute("data-cfasync","false");
    document.head.appendChild(ns);
  }
}
if(top){
  banner(top,{key:"35cbdedd9c84a9d08ea0bed591ddaa75",format:"iframe",height:90,width:728,params:{}},"https://bicea.org/22/35cbdedd9c84a9d08ea0bed591ddaa75",loadRectangle);
}else loadRectangle();
var social=document.createElement("script");
social.src="https://bicea.org/14/a78819601f0b71214a747d6f84f78d4b";
social.setAttribute("data-cfasync","false");
document.head.appendChild(social);
var style=document.createElement("style");
style.textContent=".ps-ad{display:flex;justify-content:center;align-items:center;max-width:100%;margin:18px auto;overflow:hidden}.ps-ad-leaderboard{min-height:90px}.ps-ad-rectangle{width:300px;min-height:250px}.ps-ad-native{min-height:80px}@media(max-width:760px){.ps-ad-leaderboard{min-height:50px}.ps-ad-leaderboard iframe{max-width:100%;height:auto}}";
document.head.appendChild(style);
})();