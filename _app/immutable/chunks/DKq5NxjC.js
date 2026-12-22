var e=`<!-- rad-recognition.v-optim · BACK | fixed by rizkym389, thanks to krmanik -->

<div class="card-body back">
  <div class="duo">
    {{#StrokeData}}<section class="block block--grid" data-xhz="strokes">
      <h2>Stroke order</h2>
      <div class="block-body block-body--center">
        <div class="writer-wrap" data-xhz="outline">
          <div id="xhz-writer" class="writer tappable" data-xhz="grid" data-char="{{text:Radical}}" data-mode="animate"></div>
          <div id="xhz-writer-hint" class="writer-hint">Tap to replay</div>
        </div>
        <div id="xhz-stroke-data" class="stroke-data">{{text:StrokeData}}</div>
      </div>
    </section>{{/StrokeData}}
    <div class="ident">
      <div class="ident-head">
        <span class="ident-glyph" data-xhz="glyph">{{Radical}}</span>
        <span class="ident-say">
          <span class="pinyin" data-xhz="pinyin">{{Pinyin}}</span>{{#Zhuyin}}<span class="zhuyin" data-xhz="zhuyin">{{Zhuyin}}</span>{{/Zhuyin}}
        </span>
      </div>
      <div class="ident-meaning" data-xhz="meaning">{{Meaning}}</div>
      <div class="ident-meta" data-xhz="meta">Kangxi {{Number}} · {{StrokeLabel}}{{#Productivity}} · {{Productivity}}{{/Productivity}}{{#Band}} · {{Band}}{{/Band}}</div>
  {{#Variants}}<div class="forms" data-xhz="forms"><span class="forms-label">also written</span>{{Variants}}</div>{{/Variants}}
  {{#Simplified}}<div class="forms" data-xhz="forms"><span class="forms-label">simplified</span>{{Simplified}}</div>{{/Simplified}}
  {{#Traditional}}<div class="forms" data-xhz="forms"><span class="forms-label">traditional</span>{{Traditional}}</div>{{/Traditional}}
  {{#Colloquial}}<div class="colloquial" data-xhz="name">
    <span class="coll-term">{{Colloquial}}</span>
    <span class="coll-pinyin">{{ColloquialPinyin}}</span>
    {{#ColloquialMeaning}}<span class="coll-en">{{ColloquialMeaning}}</span>{{/ColloquialMeaning}}
  </div>{{/Colloquial}}
  <div class="ident-readings" data-xhz="readings">
    <h2>Readings</h2>
    <table class="readings">
      {{#HanViet}}<tr><th>Hán-Việt</th><td>{{HanViet}}</td></tr>{{/HanViet}}
      {{#Japanese}}<tr><th>日本語</th><td>{{Japanese}}</td></tr>{{/Japanese}}
      {{#Korean}}<tr><th>한국어</th><td>{{Korean}}</td></tr>{{/Korean}}
    </table>
  </div>
    </div>
  </div>

  <!-- Buttons -->
  <div class="bar">
    <div class="bar-side bar-side--left">
      <button type="button" id="btnShowMenu" class="bar-btn tappable" aria-label="Show or hide parts of the card" title="Show or hide parts of the card" onclick="openSidebar('sidebar')"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9v2H4zm12 0h4v2h-4zM4 15h4v2H4zm7 0h9v2h-9z"/><path d="M13.5 5.5h2v5h-2zm-5 8h2v5h-2z"/></svg></button>
    </div>
    <div class="bar-actions" data-xhz="buttons">
      {{#Audio}}<button type="button" class="bar-btn tappable" aria-label="Play audio" title="Play audio" onclick="xhzAct('audio')"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></button>{{/Audio}}
      {{#StrokeData}}<button type="button" class="bar-btn tappable" aria-label="Replay the strokes" title="Replay the strokes" onclick="xhzAct('replay')"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L8 6l4 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg></button>{{/StrokeData}}
      {{#StrokeData}}<button type="button" class="bar-btn tappable" aria-label="Practise writing it" title="Practise writing it" onclick="xhzAct('practice')"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.2 9.4-9.4 4.1 4.1L8.1 20H4zM15 5.2l1.6-1.6a1.2 1.2 0 0 1 1.7 0l2.4 2.4a1.2 1.2 0 0 1 0 1.7L19.1 9.3z"/></svg></button>{{/StrokeData}}
    </div>
    <div class="bar-side bar-side--right" data-xhz="buttons">
      <button type="button" id="btnMoreOptions" class="bar-btn tappable" aria-label="Look it up elsewhere" title="Look it up elsewhere" onclick="openSidebar('more-info-sidebar')"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/></svg></button>
    </div>
  </div>

{{#AsWord}}<section class="block block--word" data-xhz="word">
  <h2>As a word</h2>
  <div class="block-body">{{AsWord}}</div>
</section>{{/AsWord}}

{{#Evolution}}<section class="block block--evolution" data-xhz="evolution">
  <h2>Evolution <span class="h2-cn">字源演变</span></h2>
  <div class="block-body">{{Evolution}}</div>
</section>{{/Evolution}}

{{#Regional}}<section class="block block--regional" data-xhz="regional">
  <h2>Regional forms <span class="h2-cn">字形对比</span></h2>
  <div class="block-body">{{Regional}}</div>
</section>{{/Regional}}

{{#Examples}}<section class="block block--examples" data-xhz="examples">
  <h2>Examples</h2>
  <div class="block-body">{{Examples}}</div>
</section>{{/Examples}}


<div class="foot" data-xhz="codes">
  {{#Unicode}}<span>{{Unicode}}</span>{{/Unicode}}
  {{#KangxiForm}}<span>Kangxi radical form {{KangxiForm}}</span>{{/KangxiForm}}
</div>

  <!-- Data (not shown) -->
  {{#Audio}}<div id="xhz-audio" class="audio-holder">{{Audio}}</div>{{/Audio}}
</div>

<!-- Left drawer: settings -->
<div id="sidebar" class="sidebar" aria-label="Show or hide parts of the card">
  <div class="xhz-drawer-head">
    <span class="xhz-brand-chip"><span class="xhz-brand-mark">写</span>Anki-xiehanzi</span>
    <a class="xhz-drawer-close tappable" aria-label="Close" onclick="closeSidebar('sidebar')"><svg class="xd-ico xd-ico-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 6 6 18M6 6l12 12"/></svg></a>
  </div>
  <section id="sidebar-toggles">
    <div class="xhz-side-note"><div class="xhz-side-note-title">Show</div><div class="xhz-side-note-sub">Changes this side only.</div></div>
  </section>
  <div class="xhz-drawer-foot">
    <a class="xhz-foot-link tappable" href="https://github.com/krmanik/Anki-xiehanzi"><svg class="xd-ico xd-ico-github" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg><span>View on GitHub</span><svg class="xd-ico xd-ico-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 17 17 7M7 7h10v10"/></svg></a>
    <div class="xhz-foot-meta"><span class="xhz-tier-chip">Premium</span><span>写汉字 · Radicals</span></div>
  </div>
</div>

<!-- Right drawer: look it up elsewhere -->
<div id="more-info-sidebar" class="more-info-sidebar" aria-label="Look it up elsewhere">
  <div class="xhz-drawer-head">
    <span class="xhz-brand-chip"><span class="xhz-brand-mark">写</span>Anki-xiehanzi</span>
    <a class="xhz-drawer-close tappable" aria-label="Close" onclick="closeSidebar('more-info-sidebar')"><svg class="xd-ico xd-ico-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 6 6 18M6 6l12 12"/></svg></a>
  </div>
  <div class="sidebar-section-title">Look it up</div>
  <div class="more-links">
    <a class="more-link tappable" href="plecoapi://x-callback-url/df?hw={{text:Radical}}"><span class="more-name">Pleco</span><span class="more-note">iOS · Android</span></a>
    <a class="more-link tappable" href="https://www.zdic.net/hans/{{text:Radical}}"><span class="more-name">zdic 汉典</span><span class="more-note">Chinese</span></a>
    <a class="more-link tappable" href="https://www.mdbg.net/chinese/dictionary?wdqb={{text:Radical}}"><span class="more-name">MDBG</span><span class="more-note">Dictionary</span></a>
    <a class="more-link tappable" href="https://hanzicraft.com/character/{{text:Radical}}"><span class="more-name">HanziCraft</span><span class="more-note">Breakdown</span></a>
    <a class="more-link tappable" href="https://en.wiktionary.org/wiki/{{text:Radical}}"><span class="more-name">Wiktionary</span><span class="more-note">Etymology</span></a>
    <a class="more-link tappable" href="http://dict.youdao.com/search?q={{text:Radical}}"><span class="more-name">Youdao</span><span class="more-note">Chinese</span></a>
    <a class="more-link tappable" href="https://forvo.com/word/{{text:Radical}}/#zh"><span class="more-name">Forvo</span><span class="more-note">Pronunciation</span></a>
    <a class="more-link tappable" href="https://tatoeba.org/en/sentences/search?from=cmn&query={{text:Radical}}"><span class="more-name">Tatoeba</span><span class="more-note">Sentences</span></a>
  </div>
</div>

<!-- ================================== -->

<!-- settings: the only script you need to edit -->
<script id="xhz-config">
/* ==================================*/
var XHZ = {
  side: "back",    // write | recognize | back (the name the saved switches live under)

  // Switches in the left menu: [part, label]
  // A row only appears for a part this note has. (the part names are saved settings: keep them)
  rows: [
    ["strokes", "Stroke order"],
    ["grid", "Grid lines"],
    ["outline", "Character outline"],
    ["glyph", "Glyph"],
    ["pinyin", "Pinyin"],
    ["zhuyin", "Zhuyin"],
    ["meaning", "Meaning"],
    ["meta", "Kangxi line"],
    ["forms", "Other forms"],
    ["name", "Teaching name"],
    ["readings", "Readings"],
    ["word", "As a word"],
    ["evolution", "Evolution"],
    ["regional", "Regional forms"],
    ["examples", "Examples"],
    ["buttons", "Buttons"],
    ["codes", "Codepoints"]
  ],

  // Stroke writer
  writer: {
    engine: "_xhz-hanzi-writer.js",   // Hanzi Writer, in the media folder
    padding: 6,
    speed: 1,                         // stroke animation speed
    delay: 200,                       // ms between strokes
    hintAfter: 2,                     // wrong strokes before a hint
    quiz: [170, 250, 0.55],           // grid size on the question: [smallest, largest, share of the screen width]
    animate: [140, 184, 0.4],         // grid size on the answer
    text: { write: "Write it", replay: "Tap to replay", done: "Done" }
  }
};
<\/script>

<!-- menus, drawers and switches -->
<script id="xhz-panel">
var ROOT=document.querySelector(".card-body"),KEY="xhz.hide2."+XHZ.side;function byId(e){return document.getElementById(e)}function quiet(e){e&&e.catch&&e.catch(function(){})}function readHidden(){try{return localStorage.getItem(KEY)}catch(e){return null}}function writeHidden(e){try{localStorage.setItem(KEY,e.join(","))}catch(t){}}function ankiWhenReady(e){document.readyState==="loading"?document.addEventListener("DOMContentLoaded",e,!1):e()}var xdSavedY=0,xdWatch=null;function xdTraps(e){var t=window.getComputedStyle(e);return t.transform!="none"||t.perspective!="none"||t.filter!="none"||/layout|paint|strict|content/.test(t.contain||"")||/transform|perspective|filter/.test(t.willChange||"")}function xdMove(e,t){if(t)e.xdHome||e.parentNode.insertBefore(e.xdHome=document.createComment(""),e),t.appendChild(e);else if(e.xdHome){var n=e.xdHome;e.xdHome=null,n.parentNode?n.parentNode.replaceChild(e,n):e.parentNode&&e.parentNode.removeChild(e)}}function xdPin(e){var t=e.closest(".card")||document.body,n,i=!0;for(n=t;n&&i;n=n.parentElement)i=!xdTraps(n);if(i){xdMove(e,t);var o=e.getBoundingClientRect(),r=document.elementFromPoint(o.left+8,Math.min(o.bottom,window.innerHeight)-8);i=!!r&&e.contains(r)}return i||xdMove(e,null),i}function xdSpacer(e,t){var n=e.parentElement;if(n){if(!t){n.hasAttribute("data-xd-grown")&&(n.style.minHeight=n.getAttribute("data-xd-grown"),n.removeAttribute("data-xd-grown"));return}n.hasAttribute("data-xd-grown")||n.setAttribute("data-xd-grown",n.style.minHeight);var i=window.getComputedStyle(n),o=0;i.boxSizing!="border-box"&&(o=(parseFloat(i.paddingTop)||0)+(parseFloat(i.paddingBottom)||0)+(parseFloat(i.borderTopWidth)||0)+(parseFloat(i.borderBottomWidth)||0));var r=e.getBoundingClientRect().bottom-n.getBoundingClientRect().top;n.style.minHeight=Math.max(0,Math.ceil(r-o))+"px"}}function xdPlace(e,t){var n=t?"right":"left";e.style.top="0px",e.style[n]="0px";var i=e.getBoundingClientRect();e.style.top=-i.top+"px",e.style[n]=(t?i.right-document.documentElement.clientWidth:-i.left)+"px"}function openSidebar(e){var t=byId(e);!t||t.classList.contains("xd-open")||(closeSidebar(e=="sidebar"?"more-info-sidebar":"sidebar"),t.classList.add("xd-open"),t.style.animation="none",xdPin(t)||(xdSavedY=window.pageYOffset||0,t.classList.add("xd-flow"),xdPlace(t,e!="sidebar"),xdSpacer(t,!0),window.ResizeObserver&&(xdWatch||(xdWatch=new ResizeObserver(function(n){for(var i=0;i<n.length;i++)n[i].target.classList.contains("xd-flow")&&xdSpacer(n[i].target,!0)})),xdWatch.observe(t))),t.style.animation="")}function closeSidebar(e){var t=byId(e);if(!(!t||!t.classList.contains("xd-open"))){var n=t.classList.contains("xd-flow");t.classList.remove("xd-open","xd-flow"),t.style.top=t.style.left=t.style.right="",xdMove(t,null),n&&(xdWatch&&xdWatch.unobserve(t),xdSpacer(t,!1),window.scrollTo(0,xdSavedY))}}ankiWhenReady(function(){var e=document.body.children,t;for(t=e.length-1;t>=0;t--)e[t].xdHome&&document.body.removeChild(e[t]);var n=byId("sidebar");n&&!n.classList.contains("xd-open")&&xdSpacer(n,!1)}),window.__xhzRadClickBound||(window.__xhzRadClickBound=!0,document.addEventListener("click",function(e){[["sidebar","btnShowMenu"],["more-info-sidebar","btnMoreOptions"]].forEach(function(t){var n=byId(t[0]),i=byId(t[1]);n&&(n.contains(e.target)||closeSidebar(t[0]),i&&i.contains(e.target)&&openSidebar(t[0]))})}));var initial=ROOT?Array.prototype.filter.call(ROOT.classList,function(e){return e.indexOf("xhz-h-")===0}).map(function(e){return e.slice(6)}):[],hidden=initial;(function(){var e=readHidden();if(ROOT){if(e===null){writeHidden(initial);return}hidden=e.split(",").filter(Boolean),initial.forEach(function(t){ROOT.classList.remove("xhz-h-"+t)}),hidden.forEach(function(t){ROOT.classList.add("xhz-h-"+t)})}})();function buildRows(){var e=byId("sidebar-toggles");if(!(!e||!ROOT)){var t="";XHZ.rows.forEach(function(n){var i=n[0];ROOT.querySelector('[data-xhz="'+i+'"]')&&(t+='<div class="fieldset-item"><div class="input-stack"><label for="sw-'+i+'">'+n[1]+'</label></div><input class="tappable" type="checkbox" id="sw-'+i+'" data-key="'+i+'"'+(hidden.indexOf(i)<0?" checked":"")+' onchange="xhzSet(this)"></div>')}),t&&e.insertAdjacentHTML("beforeend","<fieldset>"+t+"</fieldset>")}}function xhzSet(e){var t=e.getAttribute("data-key"),n=(readHidden()||"").split(",").filter(Boolean),i=n.indexOf(t);ROOT.classList.toggle("xhz-h-"+t,!e.checked),e.checked?i>-1&&n.splice(i,1):i<0&&n.push(t),writeHidden(n),t=="outline"&&window.xhzWriterAction&&window.xhzWriterAction("outline"),xhzSync()}function xhzSync(){if(ROOT){var e=ROOT.querySelectorAll(".ident, .prompt, .extras"),t,n,i;for(t=0;t<e.length;t++)e[t].classList.remove("col-empty");for(t=e.length-1;t>=0;t--){for(i=0,n=0;n<e[t].children.length;n++)window.getComputedStyle(e[t].children[n]).display!=="none"&&i++;i||e[t].classList.add("col-empty")}}}function playAudio(){var e=byId("xhz-audio"),t=e&&e.getElementsByTagName("*")[0];t&&(t.tagName=="AUDIO"?quiet(t.play()):t.click())}function xhzAct(e){e=="audio"?playAudio():window.xhzWriterAction&&window.xhzWriterAction(e)}window.xhzWriterAction=null,buildRows();try{xhzSync()}catch(e){}
<\/script>

<!-- stroke writer (only when the note has stroke data) -->
{{#StrokeData}}<script id="xhz-writer">
(function(){var r=XHZ.writer;function E(){var t=document.getElementById("xhz-writer");if(!t)return;if(typeof HanziWriter=="undefined"){t.classList.add("writer--missing");return}var h=t.getAttribute("data-char")||"",a=t.getAttribute("data-mode")||"animate",d=document.getElementById("xhz-stroke-data"),e=null;try{e=JSON.parse((d&&d.textContent||"").trim())}catch(n){e=null}if(!e||!e.strokes){t.classList.add("writer--missing");return}t.innerHTML="";var i=document.querySelector(".card-body"),l=document.body.classList.contains("nightMode")||document.body.classList.contains("night_mode")||document.documentElement.classList.contains("night-mode")||document.documentElement.classList.contains("night_mode");function u(n,s){try{var c=document.createElement("i"),g;return c.style.color=window.getComputedStyle(t).getPropertyValue(n).trim()||s,t.appendChild(c),g=window.getComputedStyle(c).color,t.removeChild(c),/^rgb/.test(g)?g:s}catch(q){return s}}function p(){return!(i&&i.classList.contains("xhz-h-outline"))}var f=a==="quiz"?r.quiz:r.animate,y=Math.min(f[1],Math.max(f[0],Math.round(window.innerWidth*f[2]))),o=HanziWriter.create(t,h,{charDataLoader:function(n,s){s(e)},width:y,height:y,padding:r.padding,showCharacter:!1,showOutline:p(),strokeAnimationSpeed:r.speed,delayBetweenStrokes:r.delay,strokeColor:u("--stroke",l?"#e8eaed":"#16181d"),outlineColor:u("--outline",l?"#3a3d42":"#dfe2e6"),drawingColor:u("--drawing",l?"#9aa5ff":"#4b56e8"),highlightColor:u("--ok","#4caf50"),showHintAfterMisses:r.hintAfter}),x=document.getElementById("xhz-writer-hint");function w(n){x&&(x.textContent=n)}function C(){p()?o.showOutline():o.hideOutline()}function m(){t.classList.remove("writer--quiz","writer--done"),o.cancelQuiz(),o.showOutline(),o.hideCharacter(),o.animateCharacter(),w(r.text.replay)}function L(){t.classList.add("writer--quiz"),t.classList.remove("writer--done"),C(),o.hideCharacter(),o.quiz({onComplete:function(){t.classList.add("writer--done"),w(r.text.done)}}),w(r.text.write)}window.xhzWriterAction=function(n){n==="practice"?L():n==="hint"?o.animateCharacter():n==="outline"?C():m()},t.addEventListener("click",function(n){n&&n.stopPropagation&&n.stopPropagation(),t.classList.contains("writer--quiz")||m()}),a==="quiz"?L():m()}function v(t){if(typeof HanziWriter!="undefined")return t();var h=window.xhzEngineQueue||(window.xhzEngineQueue=[]);if(h.push(t),window.xhzEngineLoading)return;window.xhzEngineLoading=!0;function a(){window.xhzEngineLoading=!1;var e=window.xhzEngineQueue||[];window.xhzEngineQueue=[];for(var i=0;i<e.length;i++)e[i]()}function d(e){var i=document.createElement("script");e?i.textContent=e:(i.src=r.engine,i.onload=i.onerror=a),document.head.appendChild(i),e&&a()}try{fetch(r.engine).then(function(e){return e.ok?e.text():""}).then(function(e){e&&e.indexOf("HanziWriter")!==-1?d(e):a()}).catch(function(){d("")})}catch(e){d("")}}function z(){v(E)}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",z):z()})();
<\/script>{{/StrokeData}}

<!-- meaning format in Examples and As a word -->
<script id="xhz-format">
(function(){function o(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function g(a){var p=[],n="",t="",s=0,r,e;function l(){n+=o(t),t=""}function u(){t.slice(1).replace(/[\\])]$/,"").trim()&&(n+='<span class="sm-note">'+o(t)+"</span>"),t=""}function m(){l(),n.trim()&&p.push(n.trim()),n=""}for(r=0;r<a.length;r++)e=a.charAt(r),e==="("||e==="["?(s++===0&&l(),t+=e):(e===")"||e==="]")&&s>0?(t+=e,--s===0&&u()):s===0&&e===";"?m():s===0&&e==="/"?(l(),n+='<span class="sm-slash">/</span><wbr>'):t+=e;return s>0&&/(…|\\.\\.\\.)$/.test(a)&&u(),m(),p.join('<span class="sm-sep">&nbsp;·</span> ')}for(var f=document.querySelectorAll(".block--examples .ex-meaning, .block--word .word-meaning"),c=0;c<f.length;c++){var i=f[c];i.children.length||i.getAttribute("data-sm")||(i.setAttribute("data-sm","1"),i.innerHTML=g(i.textContent.trim()))}})();
<\/script>
`;export{e as default};