import{n as e}from"./WQG-EPVE.js";import{i as t,n,r,t as i}from"./C71TCLFc.js";var a=[`1`,`2`,`3`,`4`,`5`],o={1:`#f44336`,2:`#fbc02d`,3:`#4caf50`,4:`#03a9f4`,5:`#858585`},s=[{id:`standard`,label:e(`Standard`),colors:{...o}},{id:`pleco`,label:`Pleco`,colors:{1:`#e10000`,2:`#02b31c`,3:`#1510f0`,4:`#8900bf`,5:`#777777`}},{id:`mdbg1`,label:`MDBG · Type 1`,colors:{1:`#ff0000`,2:`#d09000`,3:`#00a000`,4:`#0044ff`,5:`#000000`}},{id:`mdbg2`,label:`MDBG · Type 2`,colors:{1:`#e30000`,2:`#02b31c`,3:`#1510f0`,4:`#8900bf`,5:`#777777`}},{id:`mdbg3`,label:`MDBG · Type 3`,colors:{1:`#0044ff`,2:`#00a000`,3:`#d09000`,4:`#ff0000`,5:`#000000`}}];function c(e,t){return e===`custom`?t:s.find(t=>t.id===e)?.colors??o}function l(e,t){let n=c(t.tonePreset,t.toneColors??o);return e.replace(/(--tone-([1-5]):\s*)[^;}]+/g,(e,t,r)=>t+n[r])}var u=(e,t=``)=>`<i class="material-icons${t&&` `+t}" aria-hidden="true">${e}</i>`,d=e=>`<span data-say="${e}">${e.replace(/\^\S*$/,``)}</span>`,f=`<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.49-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.88.5-1.08-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0"/></svg>`,p=`<a class="menu-line tappable" href="${i}" onclick="report(this)">${u(`mail`)}<span>${d(e(`Send an email`))}<small>${t}</small></span></a><a class="menu-line tappable" href="${n}" onclick="report(this)">${u(`bug_report`)}${d(e(`Open an issue on GitHub`))}</a>`,m=`var KEEP = {};`,h={how:e(`Anki on a computer forgets this menu when it closes. To keep it, open {place} and put this line in the place of the one that starts with “var KEEP”.`),place:e(`Tools › Manage Note Types › Cards › Front Template`)},g=[[`Pleco`,`plecoapi://x-callback-url/df?hw={{Simplified}}`,`_pleco.png`,` id="plecoMobile"`],[`Youdao`,`http://dict.youdao.com/search?q={{Simplified}}`,`_youdao.png`],[`HanziCraft`,`https://hanzicraft.com/character/{{Simplified}}`,`_hanzicraft.png`],[`CharacterPop`,`https://characterpop.com/characters/{{Simplified}}`,`_characterpop.svg`],[`Rtega`,`http://rtega.be/chmn/index.php?c={{Simplified}}`,`_rtega.png`],[`Tatoeba`,`https://tatoeba.org/en/sentences/search?from=cmn&query={{Simplified}}&to=`,`_tatoeba.png`],[`Wiktionary`,`https://en.wiktionary.org/wiki/{{Simplified}}#Chinese`,`_wiktionary.svg`,` onclick="this.href='https://en.wiktionary.org/wiki/'+encodeURIComponent('{{Traditional}}'.replace(/[〔〕]/g,''))+'#Chinese'"`]],_=(t,n,r=``)=>`<div class="menu-bar"><button type="button" class="menu-close tappable" data-say-label="${e(`Close`)}" aria-label="Close" onclick="closeSidebar('${t}')">${u(`close`)}</button></div>\n    <div class="menu-head"><img class="menu-logo" src="_xiehanzi-logo.png" alt=""><b>Anki-xiehanzi${r&&` <i>${r}</i>`}</b></div>\n    <div class="menu-place">${n}</div>`,v=(t,{badge:n,card:i,links:a=``}={})=>`<!--menu-->
<div id="menu-scrim" class="menu-scrim tappable" onclick="closeMenus()"></div>
<div id="sidebar" class="sidebar tappable">
    ${_(`sidebar`,d(e(t===`front`?`Front of the card`:`Back of the card`)),n)}
    <div id="sidebar-toggles"></div>
    <div class="menu-sec menu-foot">
        <button type="button" class="menu-line tappable" onclick="resetMenu()">${u(`replay`)}${d(e(`Reset`))}</button>
        <button type="button" class="menu-line tappable" id="menu-keep" onclick="showKeep()">${u(`save`)}${d(e(`Keep my settings`))}</button>
        <div id="menu-keep-box" class="menu-box" hidden>
            <p id="menu-keep-how"></p>
            <textarea class="tappable" id="menu-keep-text" rows="3" readonly spellcheck="false"></textarea>
            <button type="button" class="menu-button tappable" onclick="copyFrom('menu-keep-text', this)">${d(e(`Copy`))}</button>
        </div>
    </div>
    <div class="menu-sec menu-foot" data-tint="flag" id="menu-report" data-word="{{Simplified}}" data-side="${i?`${i} · `:``}${t}">
        <div class="menu-title">${u(`flag`)}<span class="sidebar-section-title">${d(e(`Found an issue?`))}</span></div>
        ${p}
        <a class="menu-line tappable" href="${r}">${f}${d(e(`View it on GitHub`))}</a>
    </div>
</div>
<div id="more-info-sidebar" class="sidebar more-info-sidebar tappable">
    ${_(`more-info-sidebar`,d(e(`Dictionaries`)))}
${a}    <div class="menu-sec menu-links">
${g.map(([e,t,n,r=``])=>`        <a class="menu-link tappable"${r} href="${t}"><img src="${n}" alt=""><span>${e}</span></a>`).join(`
`)}
    </div>
</div>
<!--/menu-->`,y=String.raw`    // Settings are kept by anki-persistence. Without it (its file has not synced
    // yet) they last as long as the page, and the card still works.
    if (!window.Persistence || !Persistence.isAvailable()) {
        window.xhzMemory = window.xhzMemory || {};
        window.Persistence = {
            isAvailable: function () { return true; },
            getItem: function (k) { return k in xhzMemory ? xhzMemory[k] : null; },
            setItem: function (k, v) { xhzMemory[k] = v; },
            removeItem: function (k) { delete xhzMemory[k]; }
        };
    }
    // What the reader chose, apart from what the card fills in: "Keep my settings"
    // is made of these.
    function chosen() {
        try { return JSON.parse(Persistence.getItem("xhz-chosen") || "{}"); } catch (e) { return {}; }
    }
    function choose(key, value) {
        Persistence.setItem(key, value);
        var all = chosen();
        all[key] = value;
        Persistence.setItem("xhz-chosen", JSON.stringify(all));
    }
    function unchoose(keys) {
        var all = chosen();
        keys.forEach(function (key) { delete all[key]; if (Persistence.removeItem) Persistence.removeItem(key); });
        Persistence.setItem("xhz-chosen", JSON.stringify(all));
    }
    function showHide(type, isShow, style) {
        style = style || "inline";
        document.querySelectorAll(type).forEach(function (val) {
            val.style.display = isShow ? style : "none";
        });
    }
    // Never wait on window "load": the reviewers swap card HTML into a page that
    // loaded long ago, so "load" has fired and a listener for it would never run.
    function ankiWhenReady(fn) {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, false);
        else fn();
    }
    function textOf(el) { return el ? el.textContent.trim() : ""; }`,b=String.raw`    function openSidebar(id) {
        closeMenus();
        var el = document.getElementById(id);
        // AnkiMobile can hold the card in a layer it moves, and "fixed" is then a place in
        // that layer: put the drawer back where the reader has scrolled to.
        el.style.top = "";
        var top = parseFloat(getComputedStyle(el).top) || 0, off = el.getBoundingClientRect().top - top;
        if (Math.abs(off) > 1) el.style.top = top - off + "px";
        el.classList.add("open");
        document.getElementById("menu-scrim").classList.add("open");
    }
    function closeSidebar() { closeMenus(); }
    function closeMenus() {
        document.querySelectorAll(".sidebar, .menu-scrim").forEach(function (el) { el.classList.remove("open"); });
    }
    // A text in the card's language, where the deck has languages.
    function sayCard(text) {
        var own = typeof CARD_LANGUAGES != "undefined" && CARD_LANGUAGES && window.xhzTexts && xhzTexts[cardLanguage];
        return (own && own.card[text]) || text.replace(/\^[^\s^]*$/, "");
    }
    function sayMenu() {
        document.querySelectorAll("[data-say]").forEach(function (el) { el.textContent = sayCard(el.getAttribute("data-say")); });
        document.querySelectorAll("[data-say-label]").forEach(function (el) { el.setAttribute("aria-label", sayCard(el.getAttribute("data-say-label"))); });
    }
    function menuIcon(name) { return '<i class="material-icons" aria-hidden="true">' + name + '</i>'; }
    function menuSay(text) { return '<span data-say="' + text + '">' + sayCard(text) + '</span>'; }

    // One section a title. Row shapes:
    //   ["owner", id, label]                         a switch beside the title: off, it folds the section
    //   ["toggle", id, label]                        a tile
    //   ["number", id, label, value, min, max, step] a slider
    //   ["select", id, label, [option, ...]]         a row of choices
    //   ["ask", [name, ...]]                         what the front asks with
    //   ["languages"]                                cardLanguages.ts
    function buildSections(targetId, sections) {
        var target = document.getElementById(targetId);
        if (!target) return;
        var ROWS = {
            toggle: function (r) {
                return '<label class="menu-tile tappable"><input class="tappable" type="checkbox" id="' + r[1] + '" onchange="setPrefs(this)">' + menuSay(r[2]) + '</label>';
            },
            number: function (r) {
                return '<div class="menu-range"><label for="' + r[1] + '">' + menuSay(r[2]) + '</label><output>' + r[3] + '</output><input class="tappable" type="range" id="' + r[1] + '" min="' + r[4] + '" max="' + r[5] + '" step="' + r[6] + '" value="' + r[3] + '" oninput="showNumber(this)" onchange="setPrefs(this)"></div>';
            },
            // The writing script reads the select; the buttons are its face.
            select: function (r) {
                return '<div class="menu-choice"><span class="menu-name">' + menuSay(r[2]) + '</span><div class="menu-seg" data-for="' + r[1] + '">' + r[3].map(function (o, i) {
                    return '<button type="button" class="tappable" onclick="pickOption(\'' + r[1] + '\',' + i + ')">' + o + '</button>';
                }).join('') + '</div><select hidden id="' + r[1] + '">' + r[3].map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></div>';
            },
            ask: function (r) {
                return '<div class="menu-seg menu-ask" id="ask-with">' + r[1].map(function (o) {
                    return '<button type="button" class="tappable" data-ask="' + o + '" onclick="askWith(\'' + o + '\')">' + menuSay(o) + '</button>';
                }).join('') + '</div>';
            },
            languages: function () { return languageRows(); }
        };
        target.innerHTML = sections.filter(function (s) { return s[1] && s[1].length; }).map(function (s) {
            var owner = s[1][0][0] == "owner" ? s[1][0] : null, body = '', tiles = false;
            (owner ? s[1].slice(1) : s[1]).forEach(function (r) {
                if ((r[0] == "toggle") != tiles) { tiles = !tiles; body += tiles ? '<div class="menu-tiles">' : '</div>'; }
                body += ROWS[r[0]](r);
            });
            if (tiles) body += '</div>';
            return '<div class="menu-sec" data-tint="' + s[2] + '"><div class="menu-title">' + menuIcon(s[2]) + '<span class="sidebar-section-title">' + menuSay(s[0]) + '</span>' +
                (owner ? '<input class="menu-switch tappable" type="checkbox" role="switch" id="' + owner[1] + '" data-say-label="' + owner[2] + '" aria-label="' + sayCard(owner[2]) + '" onchange="setPrefs(this)">' : '') +
                '</div><div class="menu-body">' + body + '</div></div>';
        }).join('');
    }
    // Ids of every switch in the sections.
    function toggleIdsOf(sections) {
        var ids = [];
        sections.forEach(function (s) {
            (s[1] || []).forEach(function (r) { if (r[0] == "toggle" || r[0] == "owner") ids.push(r[1]); });
        });
        return ids;
    }
    // A section whose own switch is off has nothing to set.
    function syncDependentRows() {
        document.querySelectorAll(".menu-switch").forEach(function (sw) {
            sw.closest(".menu-sec").querySelector(".menu-body").style.display = sw.checked ? "" : "none";
        });
    }

    function colorClassOf(id) {
        return { "text-color-hanzi": "no-hanzi-color", "text-color-pinyin": "no-pinyin-color", "text-ex-color-hanzi": "no-ex-hanzi-color", "text-ex-color-pinyin": "no-ex-pinyin-color" }[id];
    }
    // Rows about the strokes: there is nothing of that name on the card to hide.
    var DRAW_IDS = ["text-grid", "text-outline", "text-stroke-color"];

    function applyField(id, isShow) {
        if (id == "text-pinyin") showHide(".pinyin", isShow);
        if (id == "text-zhuyin") showHide(".zhuyin", isShow);
        if (id == "text-tones") setTones(isShow);
        if (id == "text-ex-pinyin" || id == "text-ex-translation") {
            mark(id.replace("text-", "show-"), isShow);
            mark(id.replace("text-", "hide-"), !isShow);
        }
        if (id == "text-sim") showHide("#char-sim-id", isShow);
        if (id == "text-trad") { showHide("#char-trad-id", isShow); showHide(".sep", isShow); }
        if (id == "text-writing") mark("no-writing", !isShow);
        if (id == "text-grid") mark("no-grid", !isShow);
        if (colorClassOf(id)) mark(colorClassOf(id), !isShow);
        var el = DRAW_IDS.indexOf(id) == -1 && document.getElementById(id.replace("text-", "char_"));
        if (el) el.style.display = isShow ? "" : "none";
    }
    function startsOn(id) {
        if (colorClassOf(id)) return colorsAtFirst[id];
        if (isAskField(id)) return (ASK_MODES[ASK_WITH] || ASK_MODES.Hanzi).indexOf(id) != -1;
        return defaultOff.indexOf(id) == -1;
    }

    // Puts every field and switch the way this side has it. The writing script
    // calls it too, when a finished word is written again.
    function initSwitchPrefs() {
        switchIdList.forEach(function (id) {
            var cb = document.getElementById(id);
            if (!cb) return;
            var stored = Persistence.getItem(prefKey(id));
            var on = stored != null ? String(stored) != "false" : startsOn(id);
            cb.checked = on;
            // The writing script reads some of these where they are kept.
            if (on) Persistence.setItem(prefKey(id), "true");
            applyField(id, on);
        });
        // Fields this side does not list: they ship because another card uses them.
        defaultOff.forEach(function (id) { if (!document.getElementById(id)) applyField(id, false); });
        syncAll();
    }
    function syncAll() {
        syncDependentRows();
        showTraditionalChar();
        if (typeof CARD_LANGUAGES != "undefined" && CARD_LANGUAGES) showLanguages();
        syncAsk();
    }
    // One form is enough where simplified and traditional are the same.
    function showTraditionalChar() {
        var s = document.getElementById("char_sim"), t = document.getElementById("char_trad"), cb = document.getElementById("text-trad");
        if (!s || !t || !cb || !cb.checked) return;
        var same = textOf(s) == t.textContent.replace(/[〔〕\s]/g, "");
        t.style.display = same && s.style.display != "none" ? "none" : "";
    }

    // ---- What the front asks with
    function isAskField(id) {
        return optionalFields.length > 0 && (id == "text-sim" || optionalFields.indexOf(id) != -1);
    }
    function askWith(name) {
        switchIdList.filter(isAskField).forEach(function (id) {
            var cb = document.getElementById(id), on = ASK_MODES[name].indexOf(id) != -1;
            if (cb.checked == on) return;
            cb.checked = on;
            choose(prefKey(id), String(on));
            applyField(id, on);
        });
        syncAll();
    }
    // Light the choice the switches add up to, and never leave the front empty: a
    // word with no example sentence asks with its hanzi instead.
    function syncAsk() {
        var row = document.getElementById("ask-with");
        if (!row) return;
        var on = switchIdList.filter(function (id) { return isAskField(id) && document.getElementById(id).checked; }), name = "";
        for (var m in ASK_MODES) if (ASK_MODES[m].join() == on.join()) name = m;
        row.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-ask") == name); });
        var pin = document.getElementById("char_pinyin");
        if (pin) pin.classList.toggle("ask-solo", name == "Pinyin");
        var sim = document.getElementById("char_sim");
        if (!on.length || !sim || document.getElementById("text-sim").checked) return;
        var blank = on.every(function (id) {
            var el = document.getElementById(id.replace("text-", "char_"));
            return !textOf(el && (el.querySelector(".meaning-content") || el));
        });
        sim.style.display = blank ? "" : "none";
    }
    // Mark the word being asked in each example, or a sentence is no question.
    function markAskedWord() {
        var word = textOf(document.getElementById("char_sim"));
        if (!word) return;
        document.querySelectorAll(".examples-ask .example-sim").forEach(function (line) {
            var chars = line.querySelectorAll("span");
            for (var i = 0; i + word.length <= chars.length; i++) {
                var run = "";
                for (var j = i; run.length < word.length && j < chars.length; j++) run += chars[j].textContent;
                if (run == word) while (j > i) chars[--j].classList.add("asked");
            }
        });
    }

    // ---- Sliders and choices
    var NUMBER_KEYS = { "draw-size": "write-size", "stroke-size": "write-brush", "hint-miss": "write-hint", "text-size": "xhz-text-size" };
    function numberKey(id) { return (id == "text-size" ? "" : frontBack) + NUMBER_KEYS[id]; }
    function showNumber(e) {
        e.previousElementSibling.textContent = e.value + (e.id == "text-size" ? "%" : "");
        e.style.setProperty("--at", (e.value - e.min) / (e.max - e.min));
        if (e.id == "text-size") document.documentElement.style.setProperty("--text-size", e.value / 100);
    }
    function initNumbers() {
        document.querySelectorAll('.menu-range input').forEach(function (e) {
            // A grid wider than the screen cannot be written in.
            if (e.id == "draw-size") e.max = Math.max(+e.min, Math.min(+e.max, gridRoom()));
            var stored = Persistence.getItem(numberKey(e.id));
            e.value = stored != null ? stored : e.defaultValue;
            showNumber(e);
        });
    }
    function pickOption(id, i) {
        var sel = document.getElementById(id);
        sel.selectedIndex = i;
        setPrefs(sel);
    }
    function showOption(sel) {
        document.querySelectorAll('[data-for="' + sel.id + '"] button').forEach(function (b, i) { b.setAttribute("aria-pressed", i == sel.selectedIndex); });
    }
    function initPractice() {
        var sel = document.getElementById("practice-select");
        if (!sel) return;
        sel.selectedIndex = +Persistence.getItem(prefKey(sel.id)) || 0;
        showOption(sel);
    }
    // The writing script takes these in once, as it starts; later changes are put there.
    function redrawWriter() {
        var sel = document.getElementById("practice-select");
        if (!sel || typeof doPractice != "function" || !window.writerStarted) return;
        characters = document.getElementById(sel.selectedIndex ? "char_trad" : "char_sim").textContent;
        charWidth = charHeight = charHW = document.getElementById("draw-size").value;
        strokeWidth = document.getElementById("stroke-size").value;
        strokeAfterMisses = document.getElementById("hint-miss").value;
        stroke_color = cssVar("--stroke", "#555");
        drawing_color = cssVar("--drawing", "#333");
        var back = document.getElementById("back");
        doPractice(!!back && back.classList.contains("practising"));
        showNextAndRevealBtn(!back || back.classList.contains("practising"));
    }

    function setPrefs(e) {
        // Focus left on a switch takes Anki's space bar.
        if (e.blur) e.blur();
        if (e.type == "range") {
            choose(numberKey(e.id), e.value);
            showNumber(e);
            return e.id == "text-size" ? undefined : redrawWriter();
        }
        if (e.id == "practice-select") {
            choose(prefKey(e.id), e.selectedIndex);
            showOption(e);
            return redrawWriter();
        }
        if (e.type != "checkbox") return;
        choose(prefKey(e.id), String(e.checked));
        applyField(e.id, e.checked);
        syncAll();
        if (e.id == "text-writing" && e.checked) startWriter();
        if (e.id == "text-outline" || e.id == "text-stroke-color") redrawWriter();
    }

    // ---- The foot of the menu
    function resetMenu() {
        var ids = [];
        document.querySelectorAll(".menu-range input").forEach(function (e) { ids.push(numberKey(e.id)); });
        switchIdList.concat("practice-select").forEach(function (id) { ids.push(prefKey(id)); });
        unchoose(ids);
        initNumbers();
        initPractice();
        initSwitchPrefs();
        redrawWriter();
    }
    function showKeep() {
        document.getElementById("menu-keep-how").textContent = sayCard("${h.how}").replace("{place}", sayCard("${h.place}"));
        document.getElementById("menu-keep-text").value = "var KEEP = " + JSON.stringify(chosen()) + ";";
        fold("menu-keep-box");
    }
    function fold(id) {
        var box = document.getElementById(id);
        box.hidden = !box.hidden;
        if (!box.hidden && box.scrollIntoView) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    function copyFrom(id, button) {
        var box = document.getElementById(id), done = false;
        var copied = function () { button.classList.add("done"); box.blur(); };
        box.focus();
        box.select();
        try { done = document.execCommand("copy"); } catch (e) { /* the other way, then */ }
        if (done) copied();
        // Refused too: the text stays selected, to copy by hand.
        else if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(copied, function () {});
    }
    // Telling us: a draft with the card under it, and above it a corrected meaning, or room to write.
    function report(link) {
        var card = document.getElementById("menu-report"), word = card.getAttribute("data-word");
        var fix = link.closest("#fix-box") ? document.getElementById("fix-text").value : "";
        // The card before may have been one with languages, and left its own behind.
        var many = !!window.CARD_LANGUAGES;
        var sound = many && cardReadings[0] ? cardReadings[0].pinyin : textOf(document.getElementById("char_pinyin"));
        var body = [fix, "", "—", (word + " " + sound).trim() + " · " + card.getAttribute("data-side") + " · " + (many ? cardLanguage : "en"), navigator.userAgent];
        var to = link.href.split("?")[0], mail = to.indexOf("mailto:") == 0;
        link.href = to + (mail ? "?subject=" + encodeURIComponent("Anki-xiehanzi · " + word) : "?title=" + encodeURIComponent(word)) + "&body=" + encodeURIComponent(body.join("\r\n"));
    }

    function playAudio() {
        var audioEl = document.getElementById('audio');
        if (!audioEl) return;
        var audio = audioEl.getElementsByTagName("*");
        if (audio[0]) audio[0].tagName == "AUDIO" ? audio[0].play() : audio[0].click();
    }`,x=`    // This deck has no languages.
    if (typeof CARD_LANGUAGES != "undefined") CARD_LANGUAGES = undefined;`,S=(e,t)=>`<script>
    // Your own settings. On a computer Anki forgets the menu when it closes: "Keep my
    // settings" in the menu gives the line to put in the place of the next one.
    ${m}
    // How the front asks, when the deck lets the reader choose: a name in ASK_MODES.
    var ASK_WITH = "Hanzi";
    // This menu belongs to one side of the card and sets only that side: what it
    // keeps is named after the side, so the two never write over each other.
    var frontBack = "${e}";
    // Fields the front can show but starts without.
    var optionalFields = [];
    var ASK_MODES = {
        Hanzi: ["text-sim"],
        Meaning: ["text-simple"],
        Pinyin: ["text-pinyin"],
        Audio: [],
        Sentence: ["text-examples"]
    };
    // Its own name: v2.4 kept the back's switches under "front".
    if (optionalFields.length) frontBack = "ask-";
    function prefKey(id) { return frontBack + id; }
    // What a switch changes by a class.
    function mark(cls, on) { document.body.classList.toggle(cls, on); }
    // The widest a writing grid can be.
    function gridRoom() { return (window.innerWidth || 400) - 32; }
    var SIDEBAR_SECTIONS = [];
    // Fields shipped but not shown on this side at first.
    var defaultOff = [];

${y}
    for (var _keep in KEEP) if (Persistence.getItem(_keep) == null) choose(_keep, KEEP[_keep]);

${t}

${b}

${x}
    var colorsAtFirst = {};
    ["text-color-hanzi", "text-color-pinyin", "text-ex-color-hanzi", "text-ex-color-pinyin"].forEach(function (id) { colorsAtFirst[id] = !document.body.classList.contains(colorClassOf(id)); });
    var charClass = (document.getElementById("char-sim-id") || document.createElement("i")).children;
    // Phones keep the menu by themselves, and have Pleco. On <html>: Anki writes the
    // body's classes anew after a question's scripts.
    var onComputer = window.ankiPlatform == "desktop" && typeof pycmd == "function";
    document.documentElement.classList.toggle("on-computer", onComputer);
    buildSections("sidebar-toggles", SIDEBAR_SECTIONS);
    var switchIdList = toggleIdsOf(SIDEBAR_SECTIONS);
    var btnAudio = document.getElementById("btnPlayAudio");
    if (btnAudio) btnAudio.onclick = playAudio;

    // At once, not on DOMContentLoaded: everything it touches is above this script,
    // and the writing script below reads what it sets.
    function initSide() {
        window.writerStarted = false;
        if (typeof CARD_LANGUAGES != "undefined" && CARD_LANGUAGES) startLanguages();
        initNumbers();
        initPractice();
        initSwitchPrefs();
        colorChars();
        colorPinyin();
        initMeaning();
        if (optionalFields.length) markAskedWord();
    }
    initSide();
<\/script>`,C=`
/* ---- The menu ---- */
.sidebar, .menu-scrim {
  --m-card: var(--surface2, #fff);
  --m-tile: var(--surface3, #f6f6f6);
  --m-line: var(--surface4, #ddd);
  --m-ink: var(--text1, #333);
  --m-soft: var(--text2, #666);
  --m-on: var(--accent, #1b8052);
  --m-on-ink: var(--on-accent, #fff);
  --m-sky: linear-gradient(#93d5f7, #e6f7fc 72%);
  --m-art: url(_xiehanzi-art-day.svg);
  --m-head: #14324a;
  --m-glass: rgba(255, 255, 255, 0.78);
  /* Many faint shadows, one over the other: no edge is seen where they end. */
  --m-lift: 0 1px 2px rgba(24, 48, 72, 0.03), 0 3px 8px rgba(24, 48, 72, 0.03), 0 10px 24px rgba(24, 48, 72, 0.05);
  --m-float: 0 2px 6px rgba(24, 48, 72, 0.05), 0 12px 32px rgba(24, 48, 72, 0.09), 0 32px 80px rgba(24, 48, 72, 0.14);
}
.night_mode .sidebar, .nightMode .sidebar {
  --m-card: var(--surface3, #303030);
  --m-tile: rgba(255, 255, 255, 0.055);
  --m-line: rgba(255, 255, 255, 0.14);
  --m-sky: linear-gradient(#0e1b36, #2b4a6b 72%);
  --m-art: url(_xiehanzi-art-night.svg);
  --m-head: #fff;
  --m-glass: rgba(20, 32, 52, 0.62);
  --m-lift: 0 1px 2px rgba(0, 0, 0, 0.1), 0 8px 22px rgba(0, 0, 0, 0.12);
  --m-float: 0 12px 32px rgba(0, 0, 0, 0.28), 0 32px 80px rgba(0, 0, 0, 0.36);
}
.card { font-size: calc(20px * var(--text-size, 1)); }
.char { font-size: calc(30px * var(--text-size, 1)); }
.pinyin, .zhuyin { font-size: calc(16px * var(--text-size, 1)); }
.menu-scrim {
  position: fixed;
  inset: 0;
  min-height: 100vh;
  z-index: 40;
  background: rgba(16, 30, 46, 0.34);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.28s ease, visibility 0.28s;
}
.menu-scrim.open { opacity: 1; visibility: visible; }
.sidebar {
  position: fixed;
  z-index: 41;
  --m-out: calc(16px + env(safe-area-inset-top, 0px) + env(safe-area-inset-bottom, 0px));
  top: calc(8px + env(safe-area-inset-top, 0px));
  /* By the screen, not by "bottom": see openSidebar. */
  height: calc(100vh - var(--m-out));
  left: 8px;
  width: min(344px, 100vw - 44px);
  box-sizing: border-box;
  overflow: hidden auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 0 0 12px;
  border-radius: 22px;
  background: var(--surface3, #f6f6f6);
  color: var(--m-ink);
  box-shadow: var(--m-float);
  font: 400 15px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", sans-serif;
  text-align: start;
  transform: translateX(calc(-100% - 16px));
  visibility: hidden;
  transition: transform 0.32s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.24s ease, visibility 0.32s;
  -webkit-tap-highlight-color: transparent;
}
@supports (color: color-mix(in srgb, red, blue)) {
  .sidebar { background: color-mix(in srgb, var(--surface3, #f6f6f6) 95%, #3f86b4); }
}
.night_mode .sidebar, .nightMode .sidebar { background: var(--surface2, #252525); }
@supports (height: 100dvh) { .sidebar { height: calc(100dvh - var(--m-out)); } }
.more-info-sidebar { left: auto; right: 8px; height: auto; max-height: calc(100vh - var(--m-out)); width: min(276px, 100vw - 60px); }
/* It waits where it opens. Off the right edge, in a layer that moves, it would make the
   page wider and the card slide sideways. */
.more-info-sidebar:not(.open) { transform: translateX(8px) scale(0.97); transform-origin: top right; opacity: 0; }
.sidebar.open { transform: none; visibility: visible; }
@media (prefers-reduced-motion: reduce) { .sidebar, .menu-scrim { transition: none; } }
.sidebar button, .sidebar input, .sidebar select, .sidebar textarea { font: inherit; color: inherit; margin: 0; }
.sidebar button { cursor: pointer; border: 0; background: none; padding: 0; }
/* Anki on a computer gives every button a shadow, a stronger one under the pointer. */
.sidebar button, .sidebar button:hover, .sidebar button:active { box-shadow: none; }
.sidebar :focus-visible { outline: 2px solid var(--m-on); outline-offset: 2px; }
.sidebar .material-icons { font-size: 20px; flex: none; }

.menu-bar { position: sticky; top: 0; z-index: 3; height: 0; }
.sidebar .menu-bar .menu-close {
  position: absolute;
  top: 12px;
  inset-inline-end: 12px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--m-glass);
  color: var(--m-head);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: 0 1px 3px rgba(24, 48, 72, 0.05), 0 4px 14px rgba(24, 48, 72, 0.1);
}
.menu-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  height: 150px;
  box-sizing: border-box;
  padding: 0 60px 90px 16px;
  color: var(--m-head);
}
.menu-head::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--m-art) right bottom / cover no-repeat, var(--m-sky);
  -webkit-mask-image: linear-gradient(#000 66%, transparent);
  mask-image: linear-gradient(#000 66%, transparent);
}
.sidebar[dir="rtl"] .menu-head::before { transform: scaleX(-1); }
.menu-head > * { position: relative; min-width: 0; }
.menu-logo { width: 42px; height: 42px; flex: none; margin: 0; }
.menu-head b { display: block; font-size: 17px; font-weight: 700; line-height: 1.2; letter-spacing: -0.01em; }
.menu-head b i {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.72);
  color: #6a3fb0;
  font-size: 11px;
  font-weight: 650;
  font-style: normal;
  letter-spacing: 0;
  vertical-align: 2px;
}
.night_mode .menu-head b i, .nightMode .menu-head b i { background: rgba(214, 196, 255, 0.22); color: #e6daff; }
/* What the drawer is about, on the shore below the picture: a title, not a word under the name. */
.menu-place {
  position: relative;
  margin: -14px 18px 12px;
  color: var(--m-ink);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

/* A section is a sheet of its own, its picture in a colour of its own. */
.menu-sec {
  --tint: 74, 92, 192;
  margin: 0 10px 10px;
  padding: 12px;
  border-radius: 16px;
  background: var(--m-card);
  box-shadow: var(--m-lift);
}
.menu-sec[data-tint="language"] { --tint: 29, 111, 176; }
.menu-sec[data-tint="help"] { --tint: 116, 70, 198; }
.menu-sec[data-tint="view_agenda"] { --tint: 18, 122, 92; }
.menu-sec[data-tint="palette"] { --tint: 204, 74, 18; }
.menu-sec[data-tint="gesture"] { --tint: 185, 51, 93; }
.night_mode .menu-sec, .nightMode .menu-sec { --tint: 160, 176, 255; }
.night_mode .menu-sec[data-tint="language"], .nightMode .menu-sec[data-tint="language"] { --tint: 124, 196, 245; }
.night_mode .menu-sec[data-tint="help"], .nightMode .menu-sec[data-tint="help"] { --tint: 199, 176, 255; }
.night_mode .menu-sec[data-tint="view_agenda"], .nightMode .menu-sec[data-tint="view_agenda"] { --tint: 111, 220, 187; }
.night_mode .menu-sec[data-tint="palette"], .nightMode .menu-sec[data-tint="palette"] { --tint: 255, 168, 131; }
.night_mode .menu-sec[data-tint="gesture"], .nightMode .menu-sec[data-tint="gesture"] { --tint: 255, 158, 190; }
.menu-title { display: flex; align-items: center; gap: 10px; min-height: 32px; }
.menu-title > .material-icons {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(var(--tint), 0.12);
  color: rgb(var(--tint));
  font-size: 19px;
}
.sidebar-section-title { flex: 1; min-width: 0; font-weight: 650; color: var(--m-ink); }
.menu-body > * { margin-top: 10px; }

/* The sentence-voice module styles every label on the page. */
.sidebar label { margin: 0; font-size: 14px; font-weight: 400; }

/* A field on the card: tick and name, two beside each other. */
.menu-tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.sidebar .menu-tile {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  box-sizing: border-box;
  padding: 5px 10px;
  border-radius: 12px;
  background: var(--m-tile);
  color: var(--m-soft);
  line-height: 1.2;
  cursor: pointer;
}
.menu-tile > span {
  min-width: 0;
  overflow-wrap: anywhere;
  hyphens: auto;
  hyphenate-limit-chars: 10 5 5;
  -webkit-hyphenate-limit-before: 5;
  -webkit-hyphenate-limit-after: 5;
}
.sidebar .menu-tile:has(input:checked) { color: var(--m-ink); background: color-mix(in srgb, var(--m-on) 13%, var(--m-card)); }
.menu-tile input {
  -webkit-appearance: none;
  appearance: none;
  flex: none;
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1.5px solid var(--m-soft);
  opacity: 0.55;
  cursor: pointer;
}
.menu-tile input:checked { opacity: 1; border-color: var(--m-on); background: var(--m-on); }
.menu-tile input:checked::after {
  content: "";
  width: 4px;
  height: 8px;
  margin-top: -2px;
  border: solid var(--m-on-ink);
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}
.menu-switch {
  -webkit-appearance: none;
  appearance: none;
  flex: none;
  width: 44px;
  height: 26px;
  border-radius: 13px;
  background: var(--m-line);
  cursor: pointer;
  transition: background 0.2s;
}
.menu-switch::after {
  content: "";
  display: block;
  width: 20px;
  height: 20px;
  margin: 3px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(24, 48, 72, 0.12), 0 2px 6px rgba(24, 48, 72, 0.12);
  transition: transform 0.2s;
}
.menu-switch:checked { background: var(--m-on); }
.menu-switch:checked::after { transform: translateX(18px); }
.sidebar[dir="rtl"] .menu-switch:checked::after { transform: translateX(-18px); }

/* One of a few. */
.menu-seg { display: flex; flex-wrap: wrap; gap: 6px; }
.sidebar .menu-seg button {
  min-height: 38px;
  padding: 5px 13px;
  border-radius: 12px;
  background: var(--m-tile);
  color: var(--m-soft);
  font-size: 14px;
}
.sidebar .menu-seg button[aria-pressed="true"] { background: var(--m-on); color: var(--m-on-ink); }
.menu-choice { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.menu-choice .menu-seg { flex-wrap: nowrap; }
.menu-name { font-size: 14px; }
.menu-range { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; }
.menu-range output { font-size: 13px; color: var(--m-soft); font-variant-numeric: tabular-nums; }
.menu-range input {
  -webkit-appearance: none;
  appearance: none;
  --filled: calc(11px + (100% - 22px) * var(--at, 0.5)); /* the middle of the knob */
  grid-column: 1 / -1;
  width: 100%;
  height: 26px;
  background: linear-gradient(to right, var(--m-on) var(--filled), var(--m-line) var(--filled)) center / 100% 5px no-repeat;
  border-radius: 13px;
  cursor: pointer;
}
.sidebar[dir="rtl"] .menu-range input { background-image: linear-gradient(to left, var(--m-on) var(--filled), var(--m-line) var(--filled)); }
.menu-range input::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(24, 48, 72, 0.05), 0 1px 3px rgba(24, 48, 72, 0.14), 0 4px 12px rgba(24, 48, 72, 0.16);
}
.menu-range input::-moz-range-thumb { width: 22px; height: 22px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(24, 48, 72, 0.2); }

.sidebar .menu-line, .sidebar .menu-pick {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 42px;
  box-sizing: border-box;
  text-align: start;
  text-decoration: none;
  color: var(--m-ink);
  font-size: 14px;
}
.menu-line .material-icons { color: var(--m-soft); }
.menu-line > span { min-width: 0; }
.sidebar .menu-pick { margin-top: 6px; padding: 5px 12px; border-radius: 12px; background: var(--m-tile); }
.menu-pick > span { flex: 1; min-width: 0; }
.menu-pick small { display: block; line-height: 1.25; color: var(--m-soft); font-size: 12px; }
.menu-pick .material-icons { color: var(--m-soft); transition: transform 0.2s; }
.menu-pick[aria-expanded="true"] .material-icons { transform: rotate(180deg); }
/* The list opens over the row, so the row looks like the ones beside it. */
.menu-pick { position: relative; }
.menu-pick select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; font-size: 16px; }
.menu-pick select option { color: #222; background: #fff; }
.menu-foot { padding: 6px 12px; }
.menu-foot .menu-title { padding: 6px 0; }
.menu-line small { display: block; color: var(--m-soft); font-size: 12px; overflow-wrap: anywhere; }
#menu-keep { display: none; }
.on-computer #menu-keep { display: flex; }
.on-computer #plecoMobile { display: none; }
.menu-box { padding: 12px; border-radius: 12px; background: var(--m-tile); font-size: 14px; }
.menu-box p { margin: 0 0 10px; color: var(--m-soft); }
.menu-box .menu-note { margin: 12px 0 0; }
.sidebar .menu-box .menu-line { margin-top: 8px; }
.menu-box textarea {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 9px 10px;
  border: 1px solid var(--m-line);
  border-radius: 9px;
  background: var(--m-card);
  font-size: 16px;
  line-height: 1.35;
  resize: vertical;
}
#menu-keep-text { font: 12px/1.4 ui-monospace, Menlo, Consolas, monospace; word-break: break-all; }
.sidebar .menu-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  margin-top: 10px;
  padding: 5px 15px;
  border-radius: 12px;
  background: var(--m-on);
  color: var(--m-on-ink);
  font-size: 14px;
}
.menu-button.done::after { content: "✓"; }
.menu-links { display: grid; gap: 2px; padding: 6px 12px; }
.menu-link { display: flex; align-items: center; gap: 12px; min-height: 46px; text-decoration: none; color: var(--m-ink); font-size: 15px; }
.menu-link img { width: 28px; height: 28px; object-fit: contain; border-radius: 7px; }
.on-computer .menu-link:hover, .on-computer .menu-line:hover { color: var(--m-on); }
#char_pinyin.ask-solo { font-size: 2em; }
.asked { border-bottom: 2px solid currentColor; }
`,w={SIMPLIFIED:`Simplified`,TRADITIONAL:`Traditional`,PINYIN:`Pinyin`,ZHUYIN:`Zhuyin`,PART_OF_SPEECH:`PartOfSpeech`,SIMPLE_MEANING:`SimpleMeaning`,DEFINITIONS:`Definitions`,BREAKDOWN:`Breakdown`,RADICAL:`Radical`,HSK_LEVEL:`HskLevel`,FREQUENCY:`Frequency`,EXAMPLES:`Examples`,AUDIO:`Audio`},T=`<script src="_anki-persistence.js"><\/script>
<script>
    if (window.ankiPlatform != "desktop" && window.Persistence_localStorage) {
        var _p = new Persistence_localStorage();
        if (_p.isAvailable()) window.Persistence = _p;
    }
<\/script>`,E=`<div id="more-info-sidebar" class="more-info-sidebar">
    <a class="fieldset-item tappable">
        <div class="more-side-brand">
            <div class="brand-title">写汉字</div>
            <div class="brand-sub-title">xiě hànzì</div>
        </div>
        <div onclick="closeSidebar('more-info-sidebar')" class="close-button close2">✖</div>
    </a>
    <a class="fieldset-item tappable" id="plecoMobile" href="plecoapi://x-callback-url/df?hw={{Simplified}}"><img src="_pleco.png"><small>Pleco</small></a>
    <a class="fieldset-item tappable" href="http://dict.youdao.com/search?q={{Simplified}}"><img src="_youdao.png"><small>Youdao</small></a>
    <a class="fieldset-item tappable" href="https://hanzicraft.com/character/{{Simplified}}"><img src="_hanzicraft.png"><small>HanziCraft</small></a>
    <a class="fieldset-item tappable" href="https://characterpop.com/characters/{{Simplified}}"><img src="_characterpop.svg"><small>CharacterPop</small></a>
    <a class="fieldset-item tappable" href="http://rtega.be/chmn/index.php?c={{Simplified}}"><img src="_rtega.png"><small>Rtega</small></a>
    <a class="fieldset-item tappable" href="https://tatoeba.org/en/sentences/search?from=cmn&query={{Simplified}}&to="><img src="_tatoeba.png"><small>Tatoeba</small></a>
    <a class="fieldset-item tappable" href="https://en.wiktionary.org/wiki/{{Simplified}}#Chinese" onclick="this.href='https://en.wiktionary.org/wiki/'+encodeURIComponent('{{Traditional}}'.replace(/[〔〕]/g,''))+'#Chinese'"><img src="_wiktionary.svg"><small>Wiktionary</small></a>
</div>`,D=e=>`<div id="sidebar" class="sidebar">
    <section>
        <fieldset style="border:none;">
            <div class="fieldset-item tappable">
                <div class="input-stack" style="text-align:center; color: var(--text2);">
                    <label for="deck-title">
                        <h3 class="brand-title">写汉字</h3>
                        <div class="brand-sub-title">xiě hànzì</div>
                    </label>
                    <a onclick="closeSidebar('sidebar')" class="close-button">✖</a>
                </div>
            </div>
        </fieldset>
    </section>
    <section id="${e}"></section>
    <section>
        <fieldset>
            <a href="https://github.com/krmanik/Anki-xiehanzi">
                <div class="fieldset-item tappable">
                    <span style="font-size:14px; text-align:center;">View it on GitHub</span>
                </div>
            </a>
        </fieldset>
    </section>
</div>`,O=`<div id="char_meaning" class="meaning-card">
    <div class="meaning-bar" onclick="toggleMeaning(this)">
        <span class="meaning-title">Definitions</span>
        <span class="meaning-arrow">&#9662;</span>
    </div>
    <div class="meaning-content">{{Definitions}}</div>
</div>`,k=`<script>
(function () {
    if (document.getElementById("xhz-sentence-voice")) return;
    var s = document.createElement("script");
    s.id = "xhz-sentence-voice";
    s.type = "module";
    s.src = "https://cdn.jsdelivr.net/gh/krmanik/anki-tts@latest/src/anki_tts.js";
    s.onerror = function () { s.remove(); };
    document.head.appendChild(s);
})();
<\/script>`,A=`<div id="char_examples" class="meaning-card examples-card">
    <div class="meaning-bar" onclick="toggleMeaning(this)">
        <span class="meaning-title">Examples</span>
        <span class="meaning-arrow">&#9662;</span>
    </div>
    <div class="meaning-content">{{Examples}}</div>
</div>`,j=`    function toneOfSyllable(s) {
        var d = s.normalize('NFD');
        if (d.indexOf('̄') >= 0) return 1;
        if (d.indexOf('́') >= 0) return 2;
        if (d.indexOf('̌') >= 0) return 3;
        if (d.indexOf('̀') >= 0) return 4;
        return 5;
    }
    function colorPinyinEl(el) {
        if (!el || el.getAttribute('data-colored')) return;
        var parts = el.textContent.split(/(\\s+|,)/);
        var html = '';
        for (var i = 0; i < parts.length; i++) {
            var p = parts[i];
            if (p === '' || p === ',' || /^\\s+$/.test(p)) html += p;
            else html += '<span class="tone' + toneOfSyllable(p) + '">' + p + '</span>';
        }
        el.innerHTML = html;
        el.setAttribute('data-colored', '1');
    }
    function colorPinyin() {
        colorPinyinEl(document.getElementById('char_pinyin'));
        document.querySelectorAll('.pinyin').forEach(colorPinyinEl);
    }
    function colorChars() {
        var s = document.getElementById('char-sim-id'), d = document.getElementById('char_sim');
        if (s && d && s.textContent.trim()) d.innerHTML = s.innerHTML;
        var st = document.getElementById('char-trad-id'), dt = document.getElementById('char_trad');
        if (st && dt && st.textContent.trim()) dt.innerHTML = '〔' + st.innerHTML + '〕';
    }
    // "Tone marks" off: ma for mā, so the reader has to know the tone. The tone
    // colours go too, or they would give it away.
    function setTones(on) {
        document.body.classList.toggle("no-tones", !on);
        var plain = function (s) { return s.normalize("NFD").replace(/[̀́̄̌ˊˇˋ˙・]/g, "").normalize("NFC"); };
        document.querySelectorAll(".example-pinyin").forEach(function (el) {
            if (el._toned == null) el._toned = el.innerHTML;
            el.innerHTML = on ? el._toned : plain(el._toned);
        });
        document.querySelectorAll("#char_pinyin,.pinyin,#char_zhuyin,.zhuyin").forEach(function (el) {
            var full = el.getAttribute("data-toned");
            if (!on && full == null) {
                full = el.textContent;
                el.setAttribute("data-toned", full);
                el.textContent = plain(full);
                el.setAttribute("data-colored", "1");
            } else if (on && full != null) {
                el.textContent = full;
                el.removeAttribute("data-toned");
                el.removeAttribute("data-colored");
                if (el.id == "char_pinyin" || el.classList.contains("pinyin")) colorPinyinEl(el);
            }
        });
    }
    function toggleMeaning(bar) {
        var card = bar.parentElement;
        var c = card.querySelector('.meaning-content');
        var willCollapse = c.style.display !== 'none';
        c.style.display = willCollapse ? 'none' : '';
        bar.classList.toggle('collapsed', willCollapse);
        var key = card.id == 'char_examples' ? 'examples-collapsed' : 'meaning-collapsed';
        if (window.Persistence && Persistence.isAvailable()) Persistence.setItem(key, willCollapse.toString());
    }
    function initMeaningCard(id, key, def) {
        var card = document.getElementById(id);
        if (!card) return;
        var bar = card.querySelector('.meaning-bar');
        if (!bar) return; // not in collapsible mode — nothing to init
        var c = card.querySelector('.meaning-content');
        if (!c || !c.textContent.trim()) { card.style.display = 'none'; return; }
        var st = Persistence.getItem(key);
        var collapsed = st != null ? st == 'true' : !!def;
        c.style.display = collapsed ? 'none' : '';
        bar.classList.toggle('collapsed', collapsed);
    }
    function initMeaning() {
        initMeaningCard('char_meaning', 'meaning-collapsed', window.MEANING_COLLAPSE_DEFAULT);
        initMeaningCard('char_examples', 'examples-collapsed', window.EXAMPLES_COLLAPSE_DEFAULT);
    }`,M=`
${T}
<script>
    var switchIdList = ["text-pinyin", "text-zhuyin", "text-meaning", "text-sim", "text-trad"];
    function initSwitchPrefs() {
        for (var _id of switchIdList) {
            var el = document.getElementById(_id.replace("text-", "char_"));
            if (el && Persistence.getItem("back" + _id) == "false") {
                el.style.display = "none";
            }
        }
    }
    // See ankiWhenReady in SIDEBAR_JS; the plain front card does not include it.
    function ankiWhenReady(fn) {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, false);
        else fn();
    }

${j}

    function initFront() { initSwitchPrefs(); colorChars(); colorPinyin(); initMeaning(); }
    if (Persistence.isAvailable()) ankiWhenReady(initFront);
<\/script>
`,N=`<div class="modal-footer1">
    <a class="btn" id="btnShowMenu" onclick="openSidebar('sidebar')">
        <div class="icon"><i class="material-icons">menu</i></div>
    </a>
    <a class="btn" id='btnPlayAudio'>
        <div class="icon">
            <i class="material-icons">play_arrow</i>
        </div>
    </a>
    <a class="btn tts-settings" onclick="window.showConfig&&window.showConfig()">
        <div class="icon"><i class="material-icons">settings</i></div>
    </a>
    <a class="btn" id='btnMoreOptions' onclick="openSidebar('more-info-sidebar')">
        <div class="icon"><i class="material-icons">more_vert</i></div>
    </a>
</div>`,P=`<div id='audio' style='display:none'>{{Audio}}</div>`;`${D(`sidebar-toggles`)}${E}`;var F=`<!--FIELDS-->\n\n${T}\n\n${v(`back`)}\n\n${S(`back`,j)}\n`,I=`${T}\n\n${v(`front`)}\n\n${S(`front`,j)}\n`,L=`    function cssVar(name, fallback) {
        var v = (getComputedStyle(document.body).getPropertyValue(name) || "").trim();
        if (!v || /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return v || fallback;
        var probe = document.createElement("i");
        probe.style.color = v;
        if (!probe.style.color) return fallback;
        document.body.appendChild(probe);
        var rgb = getComputedStyle(probe).color;
        document.body.removeChild(probe);
        if (/^rgb/.test(rgb)) return rgb;
        // oklch() and the other wide colors stay as typed: paint one pixel and read it.
        try {
            var pen = document.createElement("canvas").getContext("2d");
            pen.fillStyle = rgb;
            pen.fillRect(0, 0, 1, 1);
            var px = pen.getImageData(0, 0, 1, 1).data;
            return "rgb(" + px[0] + ", " + px[1] + ", " + px[2] + ")";
        } catch (e) { return fallback; }
    }`,R=`<script>
    // Writer colors come from the live CSS vars so they track the card theme
    // (--stroke/--outline/--drawing map to the theme's text/surface colors) and
    // the chosen tone palette (--tone-1..5, set at the top of the styling).
${L}
    var _night = document.body.classList.contains("night_mode");
    var stroke_color = cssVar("--stroke", _night ? "#ffffff" : "#555");
    var outline_color = cssVar("--outline", _night ? "#5B5B5B" : "#DDD");
    var drawing_color = cssVar("--drawing", _night ? "#fff" : "#333");
    function getToneColor(charCls) {
        var m = /char-tone([1-5])/.exec(charCls || "");
        if (!m) return cssVar("--stroke", _night ? "#ffffff" : "#555");
        return cssVar("--tone-" + m[1], stroke_color);
    }
<\/script>`,z=`<script src="_hanzi-writer.min.js"><\/script>
<script>
    // Offline stroke data: load the bundled subset, serve one character on demand.
    var HANZI_DATA = {};
    function hwCharDataLoader(char) { return HANZI_DATA[char]; }

    var charHW = document.getElementById("draw-size").value;
    var charHeight = charHW;
    var charWidth = charHW;
    var strokeWidth = document.getElementById("stroke-size").value;
    var strokeAfterMisses = document.getElementById("hint-miss").value;

    function btnTapAudio() {
        var audio = new Audio();
        audio.src = "_press.mp3";
        audio.load();
        // Refused or missing: only a tap sound, and an uncaught rejection would open
        // anki-tts's log.
        var tapped = audio.play();
        if (tapped && tapped.catch) tapped.catch(function () {});
    }

    function playAudio() {
        var audioEl = document.getElementById('audio');
        if (!audioEl) return;
        var audio = audioEl.getElementsByTagName("*");
        if (audio[0]) audio[0].tagName == "AUDIO" ? audio[0].play() : audio[0].click();
    }

    var btnAudio = document.getElementById("btnPlayAudio");
    if (btnAudio) btnAudio.onclick = playAudio;

    // Guide lines get their color from CSS (.char-grid line { stroke: var(--grid-line) }),
    // not from a stroke="" presentation attribute: var() in a presentation attribute is
    // unreliable across webviews, and the CSS rule lets card themes repoint --grid-line.
    var grid_data = \`<svg xmlns='http://www.w3.org/2000/svg' width='100%' height='100%' class='grid-color' id='grid-background-target'><g id="char_grid" class="char-grid"><line x1='0' y1='0' x2='100%' y2='100%' stroke-width='0.5' stroke-dasharray='3 3' opacity='0.4'/><line x1='100%' y1='0' x2='0' y2='100%' stroke-width='0.5' stroke-dasharray='3 3' opacity='0.4'/><line x1='50%' y1='0' x2='50%' y2='100%' stroke-width='0.7' stroke-dasharray='3 4'/><line x1='0' y1='50%' x2='100%' y2='50%' stroke-width='0.7' stroke-dasharray='3 4'/></g></svg>\`;

    var characters = document.getElementById("practice-select").selectedIndex == "0"
        ? document.getElementById('char_sim').textContent
        : document.getElementById('char_trad').textContent;

    function isHanzi(c) {
        return (c >= 0x4E00 && c <= 0x9FFF) || (c >= 0x3400 && c <= 0x4DBF) || (c >= 0xF900 && c <= 0xFAFF);
    }

    // The characters to practise, as a dense list — and the only thing anything
    // downstream is allowed to index.
    //
    // \`characters\` is the *rendered text* of a field, not a word: the traditional
    // field is bracketed by the template, so char_trad reads 〔圖書館〕 and the
    // hanzi sit at positions 1..3. Every loop below used to walk that string and
    // key its work on the raw position, which meant the traditional side numbered
    // its grid cells from 1 and — because \`charClass\` (the tone-coloured spans of
    // the simplified field) is a dense list of hanzi — shifted every stroke colour
    // by one, leaving the last character with no entry at all. Indexing this list
    // instead keeps cells, writers, tone colours and element ids on the same
    // numbering whichever form is being written.
    function practiceChars() {
        var out = [];
        for (var k = 0; k < characters.length; k++) {
            if (isHanzi(characters.charCodeAt(k))) out.push(characters[k]);
        }
        return out;
    }

    // The "Show writing" switch as saved; the row itself may not be set up yet.
    function writingIsOn() {
        var stored = Persistence.getItem(frontBack + "text-writing");
        return stored != null ? stored != "false" : defaultOff.indexOf("text-writing") == -1;
    }

    // Paint the gray practice grid synchronously, before the async stroke-data
    // fetch resolves and doPractice() runs. Without this the target div stays a
    // blank 0px box until the fetch finishes, so the grid pops in white -> gray
    // late and shoves the layout. Sized to charWidth/charHeight so it matches the
    // writer's SVG exactly (no shrink) — the writer just draws strokes inside it.
    // The finished characters in one centered row, and how large each may be: a word of
    // three or more would not fit a phone at full size, and what a centered row loses on
    // its left cannot be scrolled to. (An engine without "safe" keeps the plain center.)
    function finishedRow(box) {
        box.style.position = "unset";
        box.style.display = "flex";
        box.style.justifyContent = "center";
        box.style.justifyContent = "safe center";
        box.style.flexWrap = "nowrap";
        box.style.overflow = "auto";
        var room = box.clientWidth;
        return room ? Math.max(36, Math.min(100, Math.floor(room / practiceChars().length) - 14)) : 100;
    }

    function prefillGrid() {
        var onBack = !!document.getElementById("back");
        var box = document.getElementById(onBack ? "onfinish-character-target-div" : "character-target-div");
        if (!box) return;
        box.innerHTML = "";
        // Match the finished layout (centered single row) so the placeholder
        // doesn't flash left-aligned before doPractice centers it.
        var done = onBack ? finishedRow(box) : 0;
        var cells = practiceChars();
        for (var k = 0; k < cells.length; k++) {
            var cell = document.createElement(onBack ? 'span' : 'div');
            cell.innerHTML = grid_data;
            var svg = cell.children[0];
            svg.removeAttribute('id');
            svg.style.margin = onBack ? "6px" : "";
            svg.style.width = (done || charWidth) + "px";
            svg.style.height = (done || charHeight) + "px";
            box.appendChild(cell);
        }
        // doPractice() reveals ch_load_status on the front, and its inline
        // margin-top:-36px nets ~-12px once shown — that pulled everything below
        // the grid up when the writer kicked in. Reserve it now (shows the red
        // loading dot during the fetch; the writer recolors it on success).
        if (!onBack) {
            var status = document.getElementById("ch_load_status");
            if (status) status.style.display = "block";
        }
    }

    function generateHanziOnFinishQuiz(style = "none", finish = false) {
        var drawGrid = document.getElementById('onfinish-character-target-div');
        if (!drawGrid) return;
        drawGrid.innerHTML = "";
        drawGrid.style = "";
        var size = 40;
        if (finish) {
            size = finishedRow(drawGrid);
        } else {
            // During writing: stack completed mini-chars in a column that hugs
            // the left edge of the centered grid. The grid is centered in the
            // viewport, so its left edge is at (50% - gridWidth/2); right-align
            // a left-half-width column there so each finished char sits just
            // beside the grid, not on top of it or at the window's left edge.
            var half = (parseInt(charWidth, 10) || 200) / 2;
            drawGrid.style.position = "absolute";
            drawGrid.style.left = "0";
            drawGrid.style.width = "calc(50% - " + half + "px)";
            drawGrid.style.display = "flex";
            drawGrid.style.flexDirection = "column";
            drawGrid.style.alignItems = "flex-end";
            // On a phone the room beside the grid is narrower than a mini-char, which
            // then hung over the edge of the card: draw it as small as the room is.
            size = Math.max(20, Math.min(size, drawGrid.offsetWidth - 6 || size));
        }

        var finished = practiceChars();
        for (var n = 0; n < finished.length; n++) {
            var hanzi = finished[n];
            var span = document.createElement('span');
            span.innerHTML = grid_data;
            span.children[0].id = "onfinish-grid-background-target" + n;
            span.children[0].style.margin = finish ? "6px" : "2px";
            span.style.display = style;
            drawGrid.appendChild(span);
            setStrokeColor(n);
            HanziWriter.create("onfinish-grid-background-target" + n, hanzi, {
                charDataLoader: hwCharDataLoader,
                width: size,
                height: size,
                padding: 5,
                strokeColor: stroke_color
            });
        }
    }

    document.getElementById("btnReloadQuiz").onclick = function () {
        // Finishing a quiz reveals the answer on the question side — the hanzi,
        // the meaning, the readings (see onFinishQuiz). Restarting the quiz has
        // to put the side back the way it was configured, or the practice grid
        // sits underneath the very character it is asking for. initSwitchPrefs
        // re-applies the stored per-side switches, so this is a reset, not a
        // second set of rules that could drift from the sidebar's.
        if (typeof initSwitchPrefs === "function") initSwitchPrefs();
        // The answer side normally has no quiz — its grid is a strip of finished
        // glyphs and the practice cell is hidden. Reload there means "let me
        // write it again", so mark the side as practising: the CSS turns the
        // cell back on, and the same three calls the question side makes then
        // start a real quiz, reveal/next buttons included. onFinishQuiz drops
        // the class again when the last character is done.
        var backEl = document.getElementById("back");
        if (backEl) backEl.classList.add("practising");
        doPractice(true);
        generateHanziOnFinishQuiz("none");
        showNextAndRevealBtn(true);
    }

    function doPractice(p = false) {
        if (document.getElementById("back")) {
            generateHanziOnFinishQuiz("unset", true);
            if (!p) {
                showNextAndRevealBtn(false);
                return;
            };
        } else {
            generateHanziOnFinishQuiz("none");
        }

        // The stroke-data fetch resolves asynchronously; by then the reviewer may
        // already have swapped this card out, leaving nothing to draw into.
        var loadStatus = document.getElementById("ch_load_status");
        var drawGrid = document.getElementById('character-target-div');
        if (!loadStatus || !drawGrid) return;
        loadStatus.innerHTML = "&#8226;";
        loadStatus.style.marginBottom = "0px";
        loadStatus.style.display = "block";

        var hanziWriterList = [];
        drawGrid.innerHTML = "";

        var toWrite = practiceChars();
        for (var n = 0; n < toWrite.length; n++) {
            var div = document.createElement('div');
            div.id = "div" + n;
            div.innerHTML = grid_data;
            div.children[0].id = "grid-background-target" + n;
            drawGrid.appendChild(div);
            setStrokeColor(n);
            var hanzi = toWrite[n];
            var writer = HanziWriter.create('grid-background-target' + n, hanzi, {
                charDataLoader: hwCharDataLoader,
                onLoadCharDataSuccess: function (data) {
                    if (loadStatus) loadStatus.style.color = "#4caf50";
                },
                onLoadCharDataError: function (reason) {
                    if (loadStatus) loadStatus.style.color = "#ea2322";
                },

                width: charWidth,
                height: charHeight,
                showCharacter: false,
                showOutline: Persistence.getItem(frontBack + "text-outline") == "true" ? true : false,
                highlightOnComplete: true,
                highlightCompleteColor: stroke_color,
                drawingWidth: strokeWidth,
                strokeColor: stroke_color,
                outlineColor: outline_color,
                drawingColor: drawing_color,
                showHintAfterMisses: strokeAfterMisses,
                padding: 5
            });

            writerQuiz(writer);
            hanziWriterList.push(writer);

            var revealClickCount = 0;
            document.getElementById("btnGoNextCard").onclick = function () {
                revealClickCount = 0;
                btnTapAudio();
                writer = hanziWriterList[getCurrentHanziNum()];
                writer.showOutline();
                writer.showCharacter();

                setTimeout(function () {
                    onFinishQuizDrawHanzi();
                }, 800);

                setTimeout(function () {
                    showNextHanzi();
                }, 1000);
            };

            var outlineCb = document.getElementById("text-outline");
            if (outlineCb) outlineCb.onclick = function () {
                btnTapAudio();
                outlineCb.checked ? writer.showOutline() : writer.hideOutline();
            };

            document.getElementById("btnRevealChar").onclick = function () {
                btnTapAudio();
                writer = hanziWriterList[getCurrentHanziNum()];
                writer.showOutline();
                if (revealClickCount == 0) {
                    writer.animateCharacter();
                } else if (revealClickCount == 1) {
                    writer.showCharacter();
                } else if (revealClickCount == 2) {
                    writer.hideCharacter();
                    writer.hideOutline();
                    writerQuiz(writer);
                } else {
                    revealClickCount = -1;
                    writerQuiz(writer);
                }
                revealClickCount++;
            };

            function writerQuiz(writer) {
                writer.quiz({
                    onComplete: function (summaryData) {
                        onFinishQuizDrawHanzi();

                        setTimeout(function () {
                            showNextHanzi();
                        }, 1000)
                    }
                });
            }

            function getCurrentHanziNum() {
                var characterDiv = document.querySelector('#character-target-div');
                var characterElements = characterDiv.children;
                var len = characterElements.length;
                // A local i, not the implicit global these functions shared:
                // showNextHanzi() calls onFinishQuiz() from inside its own loop,
                // and that path re-enters generateHanziOnFinishQuiz(). One counter
                // between all of them survived only because every loop happened to
                // break first.
                for (var i = 0; i < len; i++) {
                    var style = characterElements[i].style.display;
                    if (style === 'block' || style === "") {
                        return i;
                    }
                }
            }

            function onFinishQuizDrawHanzi() {
                var finishCharacterDiv = document.getElementById('onfinish-character-target-div');
                var characterElements = finishCharacterDiv.children;
                var len = characterElements.length;
                for (var i = 0; i < len; i++) {
                    var style = characterElements[i].style.display;
                    if (style === 'none' || style === "") {
                        characterElements[i].style.display = "unset";
                        break;
                    }
                }
            }
        }
    }

    function setStrokeColor(i) {
        if (!charClass[i]) return; // no colored span for this position (punctuation, etc.)
        if (Persistence.getItem(frontBack + "text-stroke-color") == "true") {
            var toneColor = getToneColor(charClass[i].className);
            drawing_color = toneColor;
            stroke_color = toneColor;
        }
    }

    function showNextHanzi() {
        var characterDiv = document.querySelector('#character-target-div');
        var characterElements = characterDiv.children;
        var len = characterElements.length;

        for (var i = 0; i < len; i++) {
            var style = characterElements[i].style.display;
            if (style === 'block' || style === "") {
                characterElements[i].style.display = 'none';
                characterElements[(i + 1) % characterElements.length].style.display = 'block';
                onFinishQuiz(i, len);
                break;
            }
        }
    }

    function onFinishQuiz(i, len) {
        if (i != len - 1) {
            return;
        }

        if (i + 1 == len) {
            var target = document.querySelector('#character-target-div');
            if (target) target.innerHTML = "";
            var status = document.getElementById("ch_load_status");
            if (status) status.style.display = "none";
            // A re-practised answer side goes back to being an answer side, or
            // the emptied practice cell would sit there holding open its height.
            var backEl = document.getElementById("back");
            if (backEl) backEl.classList.remove("practising");
            generateHanziOnFinishQuiz("unset", true);
        }

        // A front whose fields the reader picked is still asking: show nothing more.
        if (typeof optionalFields != "undefined" && optionalFields.length) return showNextAndRevealBtn(false);

        playAudio();
        showHide("#char_sim", true);
        showTraditionalChar();
        showHide("#char_meaning", true, "block");
        // Rows exist only for fields this card type uses — treat a missing row as off.
        var pinyinCb = document.getElementById("text-pinyin");
        if (pinyinCb && pinyinCb.checked) showHide(".pinyin", true);
        var zhuyinCb = document.getElementById("text-zhuyin");
        if (zhuyinCb && zhuyinCb.checked) showHide(".zhuyin", true);
        showNextAndRevealBtn(false);
        // Layouts that collapse empty regions cached their emptiness before this
        // ran; every reveal above has to be counted once, at the end, or the
        // answer sits display:block inside a container still marked empty.
        if (typeof reflow === "function") reflow();
    }

    function showNextAndRevealBtn(show) {
        showHide("#btnGoNextCard", show, "inline-block");
        showHide("#btnRevealChar", show, "inline-block");
    }

    // The stroke data is large, so it is read only once writing is on. A run counter
    // drops the answer of a load that outlived its card.
    var writerRun = (window.writerRun || 0) + 1;
    var writerStarted = false;
    function startWriter() {
        if (writerStarted) return;
        writerStarted = true;
        var run = writerRun;
        prefillGrid();
        fetch("_hanzi-writer-data.json")
            .then(function (r) { return r.json(); })
            .then(function (d) { if (run == writerRun) HANZI_DATA = d; })
            .catch(function () { /* offline data missing; loader returns undefined */ })
            .finally(function () { if (run == writerRun) doPractice(); });
    }
    if (Persistence.isAvailable() && writingIsOn()) startWriter();
<\/script>`,B=`<div id="onfinish-character-target-div" class="tappable"></div>
<div id="character-target-div" class="tappable"></div>
<div id="ch_load_status" style="color:#ea2322; margin-top: -36px; display: none;">&#8226;</div>`,V=`    <a class="btn" id='btnRevealChar'>
        <div class="icon"><i class="material-icons">gesture</i></div>
    </a>
    <a class="btn" id='btnReloadQuiz'>
        <div class="icon"><i class="material-icons">replay</i></div>
    </a>
    <a class="btn" id='btnGoNextCard'>
        <div class="icon"><i class="material-icons">navigate_next</i></div>
    </a>
`,H=`${R}\n${z}\n`,U=e=>`
${R}

<div id="char_zhuyin">{{Zhuyin}}</div>
<div id="char_pinyin">{{Pinyin}}</div>
<div id="char_sim" class="char-card">{{Simplified}}</div>
<div id="char_trad" class="char-card">{{Traditional}}</div>
${B}
<div id='audio' style='display:none'>{{Audio}}</div>

<div class="modal-footer1">
    <a class="btn" id="btnShowMenu" onclick="openSidebar('sidebar')">
        <div class="icon"><i class="material-icons">menu</i></div>
    </a>
    <a class="btn" id='btnPlayAudio'>
        <div class="icon"><i class="material-icons">play_arrow</i></div>
    </a>
${V}    <a class="btn tts-settings" onclick="window.showConfig&&window.showConfig()">
        <div class="icon"><i class="material-icons">settings</i></div>
    </a>
    <a class="btn" id='btnMoreOptions' onclick="openSidebar('more-info-sidebar')">
        <div class="icon"><i class="material-icons">more_vert</i></div>
    </a>
</div>

<hr>

${O}

${v(e)}

${T}

${S(e,j)}
${z}
`,W=`card`,G=`old menu`,K=[[W,`/* Tone colors: change them here */
:root {
  --tone-1: #f44336;
  --tone-2: #fbc02d;
  --tone-3: #4caf50;
  --tone-4: #03a9f4;
  --tone-5: #858585;
}

:root {
  --brand-bg1: rgb(255, 117, 195);
  --brand-bg2: rgb(157, 119, 255);
  --brand-bg-gradient: linear-gradient(
    to bottom,
    var(--brand-bg2),
    var(--brand-bg2)
  );
  --thumb-highlight-color: rgba(255, 255, 254, 0.2);
  --space-xxs: 0.25rem;
  --space-xs: 0.5rem;
  --space-sm: 1rem;
  --space-md: 1.5rem;
  --space-lg: 2rem;
  --space-xl: 3rem;
  --space-xxl: 6rem;
  --isLTR: 1;
  --isRTL: -1;
}

.card {
  --title-color: var(--text2, grey);
  --time-left-color: var(--accent, teal);
  --hanzi-grid: var(--surface3, #fafafa);
  --grid-line: var(--surface4, #d4d4d4);
  --stroke: var(--text1, #555);
  --outline: var(--surface4, #ddd);
  --drawing: var(--text1, #333);
  --pinyin-color: var(--accent, #ef6c00);
  --simplified-color: var(--text1, #6495ed);
  --traditional-color: var(--text2, #00796b);
  --meaning-color: var(--text2, #607d8b);
  --icon-button-background: var(--btn-bg, var(--surface3));
  --icon-button-background-focus: var(--surface4);
  --sidebar-color: var(--text1, white);
  --sidebar-background-color: var(--surface1, #52575d);
  --header-color: var(--text1, #455a64);
  --brand-bg1: var(--accent, rgb(255, 117, 195));
  --brand-bg2: var(--accent, rgb(157, 119, 255));
  --surface1: rgb(226, 226, 226);
  --surface2: rgb(255, 255, 254);
  --surface3: rgb(249, 249, 249);
  --surface4: rgb(212, 212, 212);
  --text1: rgb(74, 74, 74);
  --text2: rgb(108, 108, 108);
  --brand: var(--accent, rgb(47, 167, 214));
  --on-accent: #ffffff;
  --thumb-highlight-color: rgba(0, 0, 0, 0.2);
  font-size: 20px;
  text-align: center;
  color: var(--text1, black);
  background-color: var(--surface2, white);
}

.card.night_mode {
  --header-color: var(--text1, white);
  --title-color: var(--text2, #00bcd4);
  --time-left-color: var(--accent, #fff);
  --hanzi-grid: var(--surface3, #262626);
  --grid-line: var(--surface4, #3b3b3b);
  --stroke: var(--text1, #ffffff);
  --outline: var(--surface4, #5b5b5b);
  --drawing: var(--text1, #fff);
  --pinyin-color: var(--accent, #27b46e);
  --simplified-color: var(--text1, #6495ed);
  --traditional-color: var(--text2, #fba910);
  --meaning-color: var(--text2, #00bfa5);
  --sidebar-color: var(--text1, white);
  --sidebar-background-color: var(--surface1, #52575d);
  --surface1: rgb(27, 27, 27);
  --surface2: rgb(37, 37, 37);
  --surface3: rgb(48, 48, 48);
  --surface4: rgb(59, 59, 59);
  --text1: rgb(240, 240, 240);
  --text2: rgb(184, 184, 184);
  --brand: var(--accent, rgb(118, 161, 184));
  --on-accent: #ffffff;
  color: var(--text1, white);
  background-color: var(--surface2, #1f1f1f);
}

.char-card {
  font-size: 3em;
}

/* Kai Ti fonts (bundle the .woff2/.ttf as media to enable) */
.win .char-card,
.mac .char-card,
.linux:not(.android) .char-card {
  font-family: "AR PL KaitiM GB", "AR PL KaitiM Big5";
}

/* Material Icon Font (bundled offline) */
@font-face {
  font-family: "Material Icons";
  font-style: normal;
  font-weight: 300;
  src: local("Material Icons"), local("MaterialIcons-Regular"),
    url(_MaterialIcons-Regular.woff2) format("woff2");
}

.material-icons {
  font-family: "Material Icons";
  font-weight: normal;
  font-style: normal;
  font-size: 24px;
  /* Preferred icon size */
  display: inline-block;
  line-height: 1;
  text-transform: none;
  letter-spacing: normal;
  word-wrap: normal;
  white-space: nowrap;
  direction: ltr;
  /* Support for all WebKit browsers. */
  -webkit-font-smoothing: antialiased;
  /* Support for Safari and Chrome. */
  text-rendering: optimizeLegibility;
  /* Support for Firefox. */
  -moz-osx-font-smoothing: grayscale;
  /* Support for IE. */
  font-feature-settings: "liga";
}

/* grid color for character */

.grid-color {
  margin: 6px;
  background-color: var(--hanzi-grid);
  padding: 2px;
  box-shadow: 0px 0px 10px -5px rgba(0, 0, 0, 0.5);
}

/* Guide lines. --grid-line defaults to --surface4; card themes repoint it to a
   text-derived tint so the lines stay visible on every theme surface. */
.char-grid line {
  stroke: var(--grid-line, var(--surface4, #d4d4d4));
}

/* "Grid" toggle hides the dashed guide lines; the writing cell stays. */
.no-grid .char-grid {
  display: none;
}

`],[G,`/* The front's "Ask with" menu. */
.fieldset-item.practice:has(#ask-with) {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
#ask-with {
  flex: none;
  width: 104px;
  height: 26px;
  background: var(--brand);
}
#char_pinyin.ask-solo {
  font-size: 2em;
}
.asked {
  border-bottom: 2px solid currentColor;
}

`],[W,`/* "Writing" switched off: no practice cell and none of its buttons. */
.no-writing #character-target-div,
.no-writing #onfinish-character-target-div,
.no-writing #ch_load_status,
.no-writing #btnRevealChar,
.no-writing #btnReloadQuiz,
.no-writing #btnGoNextCard {
  display: none !important;
}

.stroke-color {
  color: var(--stroke);
}

.outline-color {
  color: var(--outline);
}

.drawing-color {
  color: var(--drawing);
}

/* bottom button */

.modal-footer1 {
  padding-top: 15px;
  text-align: center;
}

.modal-footer1 a {
  display: inline-block;
  margin: 0 8px;
  float: none;
}

/* Sentence-voice settings. anki-tts adds its own Settings button under the card;
   once it has loaded, the bar's gear replaces it. Offline it never loads, so no
   gear. Seven buttons have to share one row on a phone. */
.modal-footer1 .tts-settings {
  display: none;
}
body:has(#ttsConfigContainer) .modal-footer1 .tts-settings {
  display: inline-block;
}
body:has(#ttsConfigContainer):has(.tts-settings) #ttsSettingsContainer {
  display: none;
}
body:has(#ttsConfigContainer) .modal-footer1 a {
  margin: 0 clamp(0px, calc((100vw - 370px) / 14), 8px);
}

.text-color1 {
  font-size: 16px;
  color: var(--pinyin-color);
}

.text-color2 {
  color: var(--traditional-color);
}

.text-color3 {
  color: var(--meaning-color);
}

.text-color4 {
  font-size: 30px;
  font-weight: bold;
  color: var(--simplified-color);
}

/* Material Icon Button */

.icon {
  margin: 3px;
  position: relative;
  display: inline-block;
  color: var(--btn-fg, var(--text2));
  background-color: var(--icon-button-background);
  border: var(--btn-border, 1px solid var(--surface4));
  width: 2rem;
  height: 2rem;
  border-radius: var(--btn-radius, 8px);
  transition: all 0.3s ease;
}

.icon .material-icons {
  font-size: 1rem;
  position: absolute;
  left: 0.5rem;
  top: 0.5rem;
  transition: all 0.3s ease;
}

.icon:hover,
.icon:focus {
  background-color: var(--icon-button-background-focus);
}

`],[G,`.sidebar {
  height: 100%;
  width: 0;
  position: fixed;
  z-index: 1;
  top: 0;
  left: 0;
  background-color: var(--surface1);
  overflow-x: hidden;
  transition: 0.5s;
  -webkit-tap-highlight-color: transparent;
}

.more-info-sidebar {
  height: 100%;
  width: 0;
  position: fixed;
  z-index: 1;
  top: 0;
  right: 0;
  background-color: var(--surface1);
  overflow-x: hidden;
  transition: 0.5s;
  -webkit-tap-highlight-color: transparent;
}

.more-info-sidebar a {
  display: flex;
  margin: 3px;
  padding: 2px;
  border-radius: 3px;
  text-decoration: none;
  color: var(--text1);
}

.more-info-sidebar img {
  width: 28px;
  margin-right: 6px;
}

/* On smaller screens, where height is less than 450px, change the style of the sidenav (less padding and a smaller font size) */

@media screen and (max-height: 450px) {
  .sidebar {
    padding-top: 15px;
  }

  .sidebar a {
    font-size: 16px;
  }
}

.more-info-btn {
  text-align: center;
}

`],[W,`img {
  border-radius: 10%;
}

.practice-ch {
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24);
  transition: all 0.3s ease;
  padding: 3px;
}

.meaning {
  text-align: left;
  display: block;
}

.tone1 {
  color: var(--tone-1);
}

.tone2 {
  color: var(--tone-2);
}

.tone3 {
  color: var(--tone-3);
}

.tone4 {
  color: var(--tone-4);
}

.tone5 {
  color: var(--tone-5);
}

.meaning-card {
  text-align: left;
  padding: 10px;
}

.char {
  font-size: 30px;
}

.pinyin {
  font-size: 16px;
}

/* Pinyin is tone-colored per syllable at runtime (.tone1..5 spans). The sidebar
   "Color hanzi" / "Color pinyin" toggles add these classes to body. */
.no-hanzi-color .char-tone1,
.no-hanzi-color .char-tone2,
.no-hanzi-color .char-tone3,
.no-hanzi-color .char-tone4,
.no-hanzi-color .char-tone5,
.no-tones .char-tone1,
.no-tones .char-tone2,
.no-tones .char-tone3,
.no-tones .char-tone4,
.no-tones .char-tone5,
.no-tones [class^="ex-tone"] {
  color: inherit !important;
}

.no-pinyin-color .pinyin,
.no-pinyin-color #char_pinyin,
.no-pinyin-color .pinyin span,
.no-pinyin-color #char_pinyin span {
  color: inherit !important;
}

.zhuyin {
  font-size: 16px;
}

.py {
  font-size: 14px;
  color: var(--text2, gray);
}

.zy {
  font-size: 14px;
  color: var(--text2, gray);
}

.header {
  color: var(--header-color);
}

.question-sub-text {
  color: #f44336;
  font-weight: bold;
}

.char-tone1 {
  color: var(--tone-1);
}

.char-tone2 {
  color: var(--tone-2);
}

.char-tone3 {
  color: var(--tone-3);
}

.char-tone4 {
  color: var(--tone-4);
}

.char-tone5 {
  color: var(--tone-5);
}

.char-sim-1 {
  margin: 2px;
  font-size: 30px;
}

.char-trad-1 {
  margin: 2px;
  font-size: 30px;
}

.char-pin-1 {
  margin: 2px;
  line-height: 32px;
}

.char-zhy-1 {
  margin: 2px;
  line-height: 32px;
}

small {
  line-height: 1.5;
}

[dir="rtl"]:root {
  --isLTR: -1;
  --isRTL: 1;
}

`],[G,`h1,
h2,
h3 {
  margin: 0;
  font-weight: 500;
}

main {
  display: grid;
  gap: var(--space-xl);
  align-content: center;
  justify-content: center;
  place-content: center;
  padding: var(--space-sm);
}

@media (min-width: 540px) {
  main {
    padding: var(--space-lg);
  }
}

@media (min-width: 800px) {
  main {
    padding: var(--space-xl);
  }
}

form {
  max-width: 89vw;
  display: grid;
  gap: var(--space-xl) var(--space-xxl);
  --repeat: auto-fit;
  align-items: flex-start;
}

section {
  display: grid;
  gap: var(--space-md);
  margin: 6px;
}

header {
  display: grid;
  gap: var(--space-xxs);
}

fieldset {
  border: 1px solid var(--surface4);
  background: var(--surface4);
  padding: 0;
  margin: 0;
  display: grid;
  gap: 1px;
  border-radius: var(--space-sm);
  overflow: hidden;
  transition: box-shadow 0.3s ease;
}

fieldset:focus-within {
  box-shadow: 0 5px 20px -10px hsla(0, 0%, 0%, 0.5);
}

fieldset a {
  text-decoration: none;
  color: var(--text1);
}

select {
  outline: none;
  border: none;
  border-radius: 12px;
  width: 34px;
  padding-left: 6px;
  color: var(--on-accent, var(--chip-fg, white));
  background: linear-gradient(to right, transparent 40px, var(--surface1) 0),
    var(--brand-bg-gradient) fixed;
  transition: background 0.5s ease;
}

select > option {
  border: none;
  border-radius: 20px;
  outline: none;
  background: var(--surface3);
  font-size: 22px;
  color: var(--text1);
}

input[type="checkbox"] {
  width: 40px;
  height: 20px;
  margin: 0;
  outline-offset: 5px;
  accent-color: var(--brand);
  position: relative;
  transform-style: preserve-3d;
  cursor: pointer;
  -webkit-appearance: none;
  background: var(--surface1);
  border-radius: 20px;
  transition: 0.5s;
  box-shadow: inset 0 0 5px rgba(0, 0, 0, 0.2);
  outline: none;
}

input:checked[type="checkbox"] {
  background: linear-gradient(to right, transparent 40px, var(--surface1) 0),
    var(--brand-bg-gradient) fixed;
  transition: background 0.5s ease;
}

input[type="checkbox"]:before {
  content: "";
  position: absolute;
  width: 20px;
  height: 20px;
  border-radius: 20px;
  top: 0;
  left: 0;
  background: white;
  transform: scale(1.1);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  transition: 0.5s;
}

input:checked[type="checkbox"]:before {
  left: 20px;
}

input[type="number"] {
  width: 40px;
  height: 20px;
  margin: 0;
  padding: 4px;
  position: relative;
  cursor: text;
  -webkit-appearance: none;
  transition: 0.5s;
  border: 1px solid var(--surface1);
  background: var(--surface3);
  border-radius: var(--space-sm);
  text-align: end;
  outline: none;
  color: var(--text1);
  place-self: center;
}

.fieldset-item {
  background: var(--surface3);
  transition: background 0.2s ease;
  display: grid;
  gap: var(--space-md);
  padding-top: var(--space-sm);
  padding-bottom: var(--space-sm);
  padding-left: var(--space-md);
  padding-right: var(--space-md);
  text-align: left;
}

.fs-item-1 {
  grid-template-columns: 1fr var(--space-xl);
}

.fs-item-2 {
  grid-template-columns: 56px 1fr;
}

.fs-item-3 {
  grid-template-columns: 1fr 1fr;
}

.fieldset-item:focus-within {
  background: var(--surface2);
}

.fieldset-item:focus-within svg {
  fill: var(--text2, #fff);
}

.fieldset-item:focus-within picture {
  -webkit-clip-path: circle(50%);
  clip-path: circle(50%);
  background: var(--brand-bg-gradient) fixed;
}

.fieldset-item > :is(.input-stack, label) {
  display: grid;
  gap: var(--space-xs);
}

.fieldset-item > .input-stack > label {
  display: contents;
}

.fieldset-item svg {
  fill: var(--text2);
  height: var(--space-md);
}

.fieldset-item > input[type="checkbox"] {
  align-self: center;
  justify-self: center;
  place-self: center;
}

`],[W,`hr {
  border: 0;
  height: 0;
  width: 100%;
  border-bottom: 1px solid var(--surface4);
}

@keyframes hwGridFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

#character-target-div {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  animation: hwGridFadeIn 0.35s ease-out;
}

#onfinish-character-target-div {
  animation: hwGridFadeIn 0.35s ease-out;
}

/* The stroke-data status dot is pulled back up over the practice cell by its own
   inline margin-top:-36px, so it covers the bottom strip of the grid — and it
   comes later in flow, so it paints on top and swallowed every stroke that began
   down there. It is a status light, never a target. */
#ch_load_status {
  pointer-events: none;
}

#character-target-div > div {
  display: none;
}

#character-target-div > :first-child {
  display: block;
}

/* Render grid SVGs as block so the inline baseline descender gap can't make the
   prefilled placeholder taller than the writer's final SVG (caused a ~12px
   shrink/jump when the writer took over). */
#character-target-div svg,
#onfinish-character-target-div svg {
  display: block;
}

#onfinish-character-target-div::-webkit-scrollbar {
  height: 0px;
  width: 0px;
}

`],[G,`.close-button {
  position: absolute;
  right: 16px;
  width: 30px;
  height: 30px;
  background: var(--close-bg, var(--accent, red));
  border-radius: 24px;
  align-self: center;
  color: var(--close-fg, var(--on-accent, white));
  line-height: 1.5;
}

.close2 {
  font-size: 16px;
  text-align: center;
  line-height: 1.8;
}

.brand-title {
  text-align: left;
  font-weight: bold;
  font-size: 18px;
}

.brand-sub-title {
  text-align: left;
  font-size: 12px;
}

.more-side-brand {
  padding: 8px;
}

.sidebar-section-title {
  padding: 10px 20px 2px;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  color: var(--text2);
}

`],[W,`.def-num {
  font-size: 0.7em;
  font-weight: 700;
  color: var(--def-num-color, var(--text2, #888));
  background: var(--def-num-bg, transparent);
  border: var(--def-num-border, none);
  border-radius: var(--def-num-radius, 0);
  padding: var(--def-num-pad, 0);
  vertical-align: middle;
}

.cl-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.cl-label {
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text2, #888);
  font-size: 0.62em;
}

.cl-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--surface4, #ddd);
  background: var(--surface3, #f5f5f5);
  font-size: 0.85em;
}

.cl-trad {
  color: var(--text2, #999);
  font-size: 0.85em;
}

.cl-pin {
  font-size: 0.7em;
  color: var(--text2, #999);
  letter-spacing: 0.02em;
}
`]];K.map(([,e])=>e).join(``);var q={FIELDS:w,MEANING_CARD:O,EXAMPLES_CARD:A,CONTROL_BAR:N,AUDIO_DIV:P,ANKI_TTS_SCRIPT:k,DECK_HTML_FRONT:M,DECK_HTML_FRONT_CHROME:I,DECK_HTML_BACK:F,DECK_HTML_WITH_HANZI_WRITER:U,WRITER_CELL:B,WRITER_BUTTONS:V,FRONT_WRITER:H,CARD_CSS:K.filter(([e])=>e===W).map(([,e])=>e).join(``)+C};export{o as a,c,p as i,l,q as n,a as o,x as r,s,L as t};