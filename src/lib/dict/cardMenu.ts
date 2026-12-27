/**
 * The menu on a card: the drawer with everything a reader can change while
 * reviewing, and the drawer of dictionary links. Markup, script and CSS, put
 * into both sides by `contants.ts`.
 *
 * What is in it comes from `sidebarSections` in `deckTemplate.ts`, as
 * `SIDEBAR_SECTIONS`; a side lists only what it shows. The languages of a deck
 * that has them are in `cardLanguages.ts`.
 *
 * The premium word decks use it too, with switches kept their own way: they bring
 * their own `prefKey`, `mark` and `gridRoom`, which `menuScript` has for the free ones.
 *
 * Desktop Anki keeps one page for the whole review and swaps cards into it, so
 * nothing here may listen on `document`: it would pile up card by card.
 */
import { MAIL_URL, NEW_ISSUE_URL, REPO, SUPPORT_EMAIL } from '../contact';
import { msg } from '../tr';

const icon = (name: string, cls = '') => `<i class="material-icons${cls && ' ' + cls}" aria-hidden="true">${name}</i>`;
/** A text of the menu: `sayMenu` puts it into the card's language. */
const said = (text: string) => `<span data-say="${text}">${text.replace(/\^\S*$/, '')}</span>`;

const GITHUB =
	'<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.49-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.88.5-1.08-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0"/></svg>';

/** The two ways to tell us; `report` puts the card into the draft. The address is there to read, for who has no mail app. */
export const REPORT_ROWS =
	`<a class="menu-line tappable" href="${MAIL_URL}" onclick="report(this)">${icon('mail')}<span>${said(msg('Send an email'))}<small>${SUPPORT_EMAIL}</small></span></a>` +
	`<a class="menu-line tappable" href="${NEW_ISSUE_URL}" onclick="report(this)">${icon('bug_report')}${said(msg('Open an issue on GitHub'))}</a>`;

/** Written over by the reader: see "Keep my settings" below. */
const KEEP_LINE = 'var KEEP = {};';

const KEEP = {
	how: msg('Anki on a computer forgets this menu when it closes. To keep it, open {place} and put this line in the place of the one that starts with “var KEEP”.'),
	place: msg('Tools › Manage Note Types › Cards › Front Template')
};

const LINKS: readonly [name: string, href: string, img: string, more?: string][] = [
	['Pleco', 'plecoapi://x-callback-url/df?hw={{Simplified}}', '_pleco.png', ' id="plecoMobile"'],
	['Youdao', 'http://dict.youdao.com/search?q={{Simplified}}', '_youdao.png'],
	['HanziCraft', 'https://hanzicraft.com/character/{{Simplified}}', '_hanzicraft.png'],
	['CharacterPop', 'https://characterpop.com/characters/{{Simplified}}', '_characterpop.svg'],
	['Rtega', 'http://rtega.be/chmn/index.php?c={{Simplified}}', '_rtega.png'],
	['Tatoeba', 'https://tatoeba.org/en/sentences/search?from=cmn&query={{Simplified}}&to=', '_tatoeba.png'],
	[
		'Wiktionary',
		'https://en.wiktionary.org/wiki/{{Simplified}}#Chinese',
		'_wiktionary.svg',
		// The entry is under the traditional form, without this deck's brackets.
		` onclick="this.href='https://en.wiktionary.org/wiki/'+encodeURIComponent('{{Traditional}}'.replace(/[〔〕]/g,''))+'#Chinese'"`
	]
];

/** The logo on the river (`scripts/build_scenes.py`, `menu`). The button stays at the top as the rest scrolls. */
const head = (id: string, title: string, badge = '') =>
	`<div class="menu-bar"><button type="button" class="menu-close tappable" data-say-label="${msg('Close')}" aria-label="Close" onclick="closeSidebar('${id}')">${icon('close')}</button></div>\n` +
	`    <div class="menu-head"><img class="menu-logo" src="_xiehanzi-logo.png" alt=""><b>Anki-xiehanzi${badge && ` <i>${badge}</i>`}</b></div>\n` +
	`    <div class="menu-place">${title}</div>`;

/** What another deck puts into the drawers: a word beside the name, the card's name in a report, rows above the links. */
interface MenuExtras {
	badge?: string;
	card?: string;
	links?: string;
}

/** Both drawers of one side. */
export const menuBlock = (side: 'front' | 'back', { badge, card, links = '' }: MenuExtras = {}): string => `<!--menu-->
<div id="menu-scrim" class="menu-scrim tappable" onclick="closeMenus()"></div>
<div id="sidebar" class="sidebar tappable">
    ${head('sidebar', said(side === 'front' ? msg('Front of the card') : msg('Back of the card')), badge)}
    <div id="sidebar-toggles"></div>
    <div class="menu-sec menu-foot">
        <button type="button" class="menu-line tappable" onclick="resetMenu()">${icon('replay')}${said(msg('Reset'))}</button>
        <button type="button" class="menu-line tappable" id="menu-keep" onclick="showKeep()">${icon('save')}${said(msg('Keep my settings'))}</button>
        <div id="menu-keep-box" class="menu-box" hidden>
            <p id="menu-keep-how"></p>
            <textarea class="tappable" id="menu-keep-text" rows="3" readonly spellcheck="false"></textarea>
            <button type="button" class="menu-button tappable" onclick="copyFrom('menu-keep-text', this)">${said(msg('Copy'))}</button>
        </div>
    </div>
    <div class="menu-sec menu-foot" data-tint="flag" id="menu-report" data-word="{{Simplified}}" data-side="${card ? `${card} · ` : ''}${side}">
        <div class="menu-title">${icon('flag')}<span class="sidebar-section-title">${said(msg('Found an issue?'))}</span></div>
        ${REPORT_ROWS}
        <a class="menu-line tappable" href="${REPO}">${GITHUB}${said(msg('View it on GitHub'))}</a>
    </div>
</div>
<div id="more-info-sidebar" class="sidebar more-info-sidebar tappable">
    ${head('more-info-sidebar', said(msg('Dictionaries')))}
${links}    <div class="menu-sec menu-links">
${LINKS.map(([name, href, img, more = '']) => `        <a class="menu-link tappable"${more} href="${href}"><img src="${img}" alt=""><span>${name}</span></a>`).join('\n')}
    </div>
</div>
<!--/menu-->`;

/** Helpers every card script leans on. First, before anything reads a setting. */
export const MENU_BASE_JS = String.raw`    // Settings are kept by anki-persistence. Without it (its file has not synced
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
    function textOf(el) { return el ? el.textContent.trim() : ""; }`;

/** Draws the menu from `SIDEBAR_SECTIONS` and carries out what is pressed in it. */
export const MENU_JS = String.raw`    function openSidebar(id) {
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
        document.getElementById("menu-keep-how").textContent = sayCard("${KEEP.how}").replace("{place}", sayCard("${KEEP.place}"));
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
    }`;

/** Where `cardLanguages.ts` goes, in a deck that has them. */
export const LANGUAGE_SLOT = '    // This deck has no languages.\n    if (typeof CARD_LANGUAGES != "undefined") CARD_LANGUAGES = undefined;';

/** The script of one side. `deckTemplate.ts` fills in the lists and the languages. */
export const menuScript = (side: 'front' | 'back', cardJs: string): string => `<script>
    // Your own settings. On a computer Anki forgets the menu when it closes: "Keep my
    // settings" in the menu gives the line to put in the place of the next one.
    ${KEEP_LINE}
    // How the front asks, when the deck lets the reader choose: a name in ASK_MODES.
    var ASK_WITH = "Hanzi";
    // This menu belongs to one side of the card and sets only that side: what it
    // keeps is named after the side, so the two never write over each other.
    var frontBack = "${side}";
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

${MENU_BASE_JS}
    for (var _keep in KEEP) if (Persistence.getItem(_keep) == null) choose(_keep, KEEP[_keep]);

${cardJs}

${MENU_JS}

${LANGUAGE_SLOT}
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
</script>`;

export const MENU_CSS = `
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
`;
