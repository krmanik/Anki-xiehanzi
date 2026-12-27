/**
 * The languages of a card: its own words in one, and what a word means in as
 * many as the reader ticks. One deck holds them all, as files beside the
 * stroke data; the notes stay the English ones, so a deck that already sits in
 * a collection gains the languages without a note being touched.
 *
 *   _xhz-words-fr-<stamp>.json   the meanings: static/data/meanings/fr.json as it is
 *   _xhz-card-fr-<stamp>.json    the words on the card: static/data/cards/fr.json
 *
 * **The stamp is not decoration.** Anki never replaces a media file whose name
 * starts with `_`: a file with new texts under its old name would stay behind,
 * unseen. `cardFiles.ts` has the stamps, from `scripts/build-card-texts.mjs`.
 *
 * Finding a word's text is `meaningOf` and `readingMeaning` of `meanings.ts`
 * once more, in the script of a card. `cardLanguages.test.ts` runs both over
 * every HSK word and wants the same answer.
 *
 * A reader's own correction is a line `fr: text` in the note's SimpleMeaning
 * or Definitions field, written with Anki's editor. So it syncs, and it stays:
 * see `data/note-dates.txt` in `docs/claude/deck-generation.md`.
 */
import { CARD_FILES } from './cardFiles';
import { REPORT_ROWS } from './cardMenu';
import { LANGUAGES } from '../meanings';
import { msg } from '../tr';

/** The media a deck with languages packs: its name there, and where the site has it. */
export const cardLanguageMedia = (): { name: string; path: string }[] =>
	Object.entries(CARD_FILES).flatMap(([code, stamp]) => [
		{ name: `_xhz-words-${code}-${stamp}.json`, path: `meanings/${code}.json` },
		{ name: `_xhz-card-${code}-${stamp}.json`, path: `cards/${code}.json` }
	]);

const TEXTS = {
	meanings: msg('Meanings in'),
	late: msg('Its file is not here yet. Sync your media.'),
	fix: msg('Fix a meaning'),
	how: msg('Correct the text here. Then paste the line into the field {field} of this note.'),
	open: msg('Copy and open the editor'),
	copy: msg('Copy'),
	after: msg('Copied. Now edit this note in Anki and paste it.'),
	tell: msg('Tell us, and we fix it for everyone')
};

/** `more`: a third file for each language, with the words only another deck has on its cards. */
export const languageJs = (more?: Record<string, string>): string => String.raw`
    // The card's language: "auto" is the one of this computer or phone. The menu
    // changes it.
    var CARD_LANGUAGE = "auto";
    var CARD_LANGUAGES = ${JSON.stringify(LANGUAGES.map((l) => [l.code, l.own]))};
    var CARD_FILES = ${JSON.stringify(CARD_FILES)};
    var cardLanguage = "en", meaningLanguages = ["en"], cardWord = "", cardReadings = [], simpleEnglish = "", fixes = [], lateLanguages = {};
    var MORE_FILES = ${JSON.stringify(more ?? {})};
    // Read files stay with the page: a computer reads each once a review. A deck with
    // more texts keeps its own: cards of two decks can follow each other.
    window.xhzStores = window.xhzStores || {};
    window.xhzTexts = xhzStores["${more ? 'more' : 'card'}"] = xhzStores["${more ? 'more' : 'card'}"] || {};
    window.xhzRun = (window.xhzRun || 0) + 1;

    function knownLanguage(code) { return CARD_LANGUAGES.some(function (l) { return l[0] == code; }); }
    function languageName(code) { return CARD_LANGUAGES.filter(function (l) { return l[0] == code; })[0][1]; }
    function rightToLeft(code) { return code == "ar"; }
    function deviceLanguage() {
        var all = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
        for (var i = 0; i < all.length; i++) {
            var c = String(all[i]);
            if (/^zh/i.test(c)) return /hant|tw|hk|mo/i.test(c) ? "zh-Hant" : "zh-Hans";
            c = c.slice(0, 2).toLowerCase();
            if (knownLanguage(c)) return c;
        }
        return "en";
    }

    // ---- What a word means (meanings.ts)
    function splitMeanings(text) {
        var out = [""], depth = 0;
        for (var i = 0; i < text.length; i++) {
            var c = text[i];
            if ("(（[".indexOf(c) != -1) depth++;
            else if (")）]".indexOf(c) != -1) depth = Math.max(0, depth - 1);
            if (!depth && /[;；؛]/.test(c)) out.push("");
            else out[out.length - 1] += c;
        }
        return out.map(function (s) { return s.trim(); }).filter(Boolean);
    }
    function together(rows, code) {
        if (rows.length == 1) return rows[0][2];
        var all = [];
        rows.forEach(function (r) { splitMeanings(r[2]).forEach(function (s) { if (all.indexOf(s) == -1) all.push(s); }); });
        return all.join(code == "ar" ? "؛ " : code == "fr" ? " ; " : code.indexOf("zh") == 0 ? "；" : "; ");
    }
    // "lán qiú", "lánqiú" and "lan2 qiu2" are one sound: its letters, then its tones.
    // A syllable without a tone counts for nothing, 5, 0 or bare. A capital stays:
    // that reading is a name.
    var TONES = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
    function soundOf(pinyin) {
        var letters = "", tones = "";
        pinyin.replace(/u:|v/g, "\u00fc").normalize("NFD").split("").forEach(function (c) {
            if (/[a-z\u0308]/i.test(c)) letters += c;
            else if (TONES[c] || /[1-4]/.test(c)) tones += TONES[c] || c;
        });
        return letters + tones;
    }
    function rowsFor(code, word) {
        var table = xhzTexts[code].words;
        return Object.prototype.hasOwnProperty.call(table, word) ? table[word] : "";
    }
    function sameSound(row, sound) { return soundOf(row[1]) == sound; }
    function readingMeaning(code, word, sound, lead) {
        var hit = rowsFor(code, word);
        if (!hit || typeof hit == "string") return lead ? hit : "";
        var rows = hit.filter(function (r) { return !r[3] && (r[1] ? sameSound(r, sound) : lead); });
        return rows.length ? together(rows, code) : "";
    }
    function meaningOf(code, word, sound) {
        var hit = rowsFor(code, word);
        if (!hit || typeof hit == "string") return hit;
        var broad = hit.filter(function (r) { return !r[3]; });
        var read = broad.filter(function (r) { return sameSound(r, sound); });
        return read.length || broad.length ? together(read.length ? read : broad, code) : "";
    }
    // What the word itself means, in the reading its card leads with.
    function wordMeaning(code) {
        var first = cardReadings.length ? cardReadings[0].sound : "";
        return readingMeaning(code, cardWord, first, true) || meaningOf(code, cardWord, first);
    }

    // ---- The reader's corrections: lines "fr: text" in a field, or a field written
    // over with plain text. They are taken out of the English and kept here, one
    // set a reading.
    function takeFixes(el, into) {
        if (!el) return;
        var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
        while (walk.nextNode()) nodes.push(walk.currentNode);
        nodes.forEach(function (node) {
            var m = /^\s*([a-z]{2}(?:-[a-z]{4})?)\s*[:：]\s*(\S[\s\S]*?)\s*$/i.exec(node.data);
            var code = m && CARD_LANGUAGES.filter(function (l) { return l[0].toLowerCase() == m[1].toLowerCase(); })[0];
            if (!code) return;
            into[code[0]] = m[2];
            var line = node.nextSibling && node.nextSibling.nodeName == "BR" ? node.nextSibling : node.previousSibling;
            if (line && line.nodeName == "BR") line.remove();
            node.data = "";
        });
    }
    function fixed(code, reading) { return (fixes[reading] || {})[code] || ""; }

    // ---- Onto the card
    function makeLine(tag, cls, code, text, main) {
        var el = document.createElement(tag);
        el.className = cls + " xhz-line" + (main ? "" : " xhz-under");
        el.lang = code;
        if (rightToLeft(code)) el.dir = "rtl";
        if (meaningLanguages.length > 2) el.setAttribute("data-lang", code.slice(0, 2) == "zh" ? "中" : code.toUpperCase());
        el.textContent = text;
        return el;
    }
    function numbered(el, text) {
        var senses = splitMeanings(text);
        if (senses.length < 2) return el;
        el.textContent = "";
        senses.forEach(function (s, i) {
            var n = document.createElement("span");
            n.className = "def-num";
            n.textContent = i + 1 + ".";
            if (i) el.appendChild(document.createElement("br"));
            el.appendChild(n);
            el.appendChild(document.createTextNode(" " + s));
        });
        return el;
    }
    // The languages with something to show: English, and those whose file is here.
    function readyLanguages() {
        return meaningLanguages.filter(function (c) { return c == "en" || xhzTexts[c]; });
    }
    function plainEnglish(el) {
        return el ? el.innerHTML.replace(/<br\s*\/?>/gi, "; ").replace(/<span class="def-num">.*?<\/span>/g, "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").trim() : "";
    }
    function sameText(a, b) {
        var norm = function (s) { return s.toLowerCase().replace(/[\s;；؛,│/]+/g, " ").trim(); };
        return norm(a) == norm(b);
    }

    function showLanguages() {
        var langs = readyLanguages();
        document.querySelectorAll(".xhz-line").forEach(function (el) { el.remove(); });

        // Each reading, in the definitions.
        cardReadings.forEach(function (r, i) {
            var english = langs.indexOf("en") != -1, before = true, any = false;
            var place = function (code, text) {
                var el = numbered(makeLine("div", "meaning", code, text, !any), text);
                before ? r.box.insertBefore(el, r.english) : r.box.insertBefore(el, r.end);
                any = true;
            };
            if (fixed("all", i)) { place(meaningLanguages[0], fixed("all", i)); }
            else langs.forEach(function (c) {
                if (c == "en" && !fixed("en", i)) { before = false; r.english.classList.toggle("xhz-under", any); any = true; return; }
                var text = fixed(c, i) || (c == "en" ? "" : i ? readingMeaning(c, cardWord, r.sound, false) : wordMeaning(c));
                if (text) place(c, text);
            });
            // A reading without a text in any of them stays in English.
            var alone = !document.contains(r.box.querySelector(".xhz-line"));
            r.english.style.display = alone || (english && !fixed("en", i) && !fixed("all", i)) ? "" : "none";
            if (alone) r.english.classList.remove("xhz-under");
        });

        // The common meaning. It goes where the definitions beside it say as much, except
        // where it stands next to the word itself.
        var box = document.getElementById("char_simple");
        if (box) {
            var definitions = document.getElementById("text-meaning"), beside = !!definitions && definitions.checked && !box.closest(".hero-col");
            var lines = [], more = !beside || Object.keys(fixes[0] || {}).length > 0;
            if (fixed("all", 0)) lines.push([meaningLanguages[0], fixed("all", 0)]);
            else langs.forEach(function (c) {
                var text = fixed(c, 0) || (c == "en" ? simpleEnglish || (beside ? "" : plainEnglish(cardReadings[0] && cardReadings[0].english)) : wordMeaning(c));
                if (!text) return;
                if (c == "en" ? simpleEnglish : !sameText(text, cardReadings.map(function (r) { return readingMeaning(c, cardWord, r.sound, r == cardReadings[0]); }).join(" "))) more = true;
                lines.push([c, text]);
            });
            if (!lines.length && simpleEnglish) { lines.push(["en", simpleEnglish]); more = true; }
            box.textContent = "";
            if (more && lines.length) {
                box.insertAdjacentHTML("beforeend", '<div class="info-card-title" data-say="Common Meaning"></div><div class="simple-content"></div>');
                lines.forEach(function (l, i) { box.lastChild.appendChild(makeLine("div", "simple-line", l[0], l[1], !i)); });
            }
        }

        // The characters.
        document.querySelectorAll(".bd-item").forEach(function (item) {
            var english = item.querySelector(".bd-def"), any = false;
            if (!english) return;
            var char = textOf(item.querySelector(".bd-char")), sound = soundOf(textOf(item.querySelector(".bd-py")));
            langs.forEach(function (c) {
                var text = c == "en" ? "" : meaningOf(c, char, sound);
                if (text) { item.insertBefore(makeLine("span", "bd-def", c, text, true), langs.indexOf(c) < langs.indexOf("en") || langs.indexOf("en") == -1 ? english : null); any = true; }
            });
            english.style.display = !any || langs.indexOf("en") != -1 ? "" : "none";
        });

        // The radicals' names.
        document.querySelectorAll(".radical-mean").forEach(function (el) {
            if (el.xhzEnglish == null) el.xhzEnglish = textOf(el);
            var names = [];
            langs.forEach(function (c) {
                var name = c == "en" ? el.xhzEnglish : xhzTexts[c].card[el.xhzEnglish + "^radical"];
                if (name && names.indexOf(name) == -1) names.push(name);
            });
            el.textContent = names.join(" · ") || el.xhzEnglish;
        });

        // Everything the deck itself says.
        document.querySelectorAll(".info-card-title, .meaning-title, .pos-chip, .cl-label, #char_freq").forEach(function (el) {
            if (!el.getAttribute("data-say")) el.setAttribute("data-say", textOf(el));
        });
        document.querySelectorAll(".reading-say, .example-tts-btn").forEach(function (el) {
            if (!el.getAttribute("data-say-label")) el.setAttribute("data-say-label", el.getAttribute("aria-label"));
        });
        sayMenu();
        var rtl = rightToLeft(cardLanguage) && !!xhzTexts[cardLanguage];
        document.querySelectorAll(".sidebar, .info-card-title, .meaning-bar").forEach(function (el) { el.dir = rtl ? "rtl" : "ltr"; });
        document.getElementById("sidebar").lang = cardLanguage;
        syncLanguageRows();
    }

    // ---- Picking
    function languageRows() {
        return '<label class="menu-pick tappable"><span id="card-language-name"></span>' + menuIcon("expand_more") +
                '<select class="tappable" id="card-language" data-say-label="Language" aria-label="Language" onchange="pickLanguage(this.value)">' + CARD_LANGUAGES.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join("") + '</select></label>' +
            '<button type="button" class="menu-pick tappable" id="meaning-pick" aria-expanded="false" onclick="foldMeanings()"><span><small>' + menuSay(${JSON.stringify(TEXTS.meanings)}) + '</small><span id="meaning-names"></span></span>' + menuIcon("expand_more") + '</button>' +
            '<div class="menu-tiles" id="meaning-tiles" style="display:none">' + CARD_LANGUAGES.map(function (l) {
                return '<label class="menu-tile tappable"><input class="tappable" type="checkbox" id="meaning-' + l[0] + '" onchange="pickMeaning(\'' + l[0] + '\', this)"><span lang="' + l[0] + '">' + l[1] + '</span></label>';
            }).join("") + '</div>' +
            '<p class="menu-note" id="menu-late" hidden></p>' +
            '<button type="button" class="menu-line tappable" onclick="fixMeaning()">' + menuIcon("edit") + menuSay(${JSON.stringify(TEXTS.fix)}) + '</button>' +
            '<div class="menu-box" id="fix-box" hidden><p id="fix-how"></p><textarea class="tappable" id="fix-text" rows="3" dir="auto" spellcheck="false"></textarea>' +
                '<button type="button" class="menu-button tappable" onclick="copyFix(this)"><span id="fix-copy"></span></button><p class="menu-note" id="fix-after" hidden></p>' +
                '<p class="menu-note" id="fix-tell">' + menuSay(${JSON.stringify(TEXTS.tell)}) + '</p>' + ${JSON.stringify(REPORT_ROWS)} + '</div>';
    }
    function syncLanguageRows() {
        var pick = document.getElementById("card-language");
        if (!pick) return;
        pick.value = cardLanguage;
        document.getElementById("card-language-name").textContent = languageName(cardLanguage);
        document.getElementById("meaning-names").innerHTML = meaningLanguages.map(function (c) { return '<bdi>' + languageName(c) + '</bdi>'; }).join(" · ");
        CARD_LANGUAGES.forEach(function (l) { document.getElementById("meaning-" + l[0]).checked = meaningLanguages.indexOf(l[0]) != -1; });
        var late = meaningLanguages.concat(cardLanguage).filter(function (c, i, all) { return lateLanguages[c] && all.indexOf(c) == i; });
        var note = document.getElementById("menu-late");
        note.hidden = !late.length;
        note.textContent = late.map(languageName).join(", ") + ": " + sayCard(${JSON.stringify(TEXTS.late)});
    }
    function foldMeanings() {
        var tiles = document.getElementById("meaning-tiles"), open = tiles.style.display == "none";
        tiles.style.display = open ? "" : "none";
        document.getElementById("meaning-pick").setAttribute("aria-expanded", open);
    }
    function keepLanguages() {
        choose("xhz-language", cardLanguage);
        choose("xhz-meanings", meaningLanguages.join(" "));
    }
    // A new language leads the meanings too, in the place of the one before it.
    function pickLanguage(code) {
        var rest = meaningLanguages.filter(function (c) { return c != code && (c == "en" || c != cardLanguage); });
        meaningLanguages = [code].concat(rest);
        cardLanguage = code;
        document.getElementById("card-language").blur();
        keepLanguages();
        readLanguages();
    }
    function pickMeaning(code, box) {
        box.blur();
        var rest = meaningLanguages.filter(function (c) { return c != code; });
        if (!box.checked && !rest.length) return void (box.checked = true);
        // English explains the others, so it stays under them.
        if (box.checked) rest.splice(code == cardLanguage ? 0 : cardLanguage != "en" && rest.indexOf("en") != -1 ? rest.indexOf("en") : rest.length, 0, code);
        meaningLanguages = rest;
        keepLanguages();
        readLanguages();
    }

    // ---- Correcting
    function fixMeaning() {
        openSidebar("sidebar");
        var code = meaningLanguages[0], line = document.querySelector("#char_simple .xhz-line");
        document.getElementById("fix-text").value = code + ": " + (fixed(code, 0) || (code == "en" ? simpleEnglish || plainEnglish(cardReadings[0] && cardReadings[0].english) : xhzTexts[code] ? wordMeaning(code) : "") || textOf(line));
        document.getElementById("fix-how").textContent = sayCard(${JSON.stringify(TEXTS.how)}).replace("{field}", "SimpleMeaning");
        document.getElementById("fix-copy").textContent = sayCard(onComputer ? ${JSON.stringify(TEXTS.open)} : ${JSON.stringify(TEXTS.copy)});
        document.getElementById("fix-after").hidden = true;
        document.querySelector("#fix-box .menu-button").classList.remove("done");
        fold("fix-box");
    }
    function copyFix(button) {
        copyFrom("fix-text", button);
        if (onComputer) return pycmd("edit");
        var after = document.getElementById("fix-after");
        after.textContent = sayCard(${JSON.stringify(TEXTS.after)});
        after.hidden = false;
    }

    // ---- Starting
    function readLanguages() {
        var run = window.xhzRun, wanted = meaningLanguages.concat(cardLanguage).filter(function (c, i, all) { return c != "en" && !xhzTexts[c] && all.indexOf(c) == i; });
        if (!wanted.length) return syncAll();
        // Not English first and the other a moment later: hold the texts back, though not for long.
        var page = document.documentElement, done = function () { page.classList.remove("xhz-wait"); };
        page.classList.add("xhz-wait");
        setTimeout(done, 900);
        var store = xhzTexts, read = function (name) {
            return name && fetch(name).then(function (r) { if (!r.ok) throw 0; return r.json(); });
        };
        Promise.all(wanted.map(function (code) {
            return Promise.all(["words", "card"].map(function (kind) { return "_xhz-" + kind + "-" + code + "-" + CARD_FILES[code] + ".json"; }).concat(MORE_FILES[code] || "").map(read)).then(function (got) {
                store[code] = { words: got[0], card: Object.assign({}, got[1], got[2] || {}) };
                delete lateLanguages[code];
            }, function () { lateLanguages[code] = true; });
        })).then(function () { if (run == window.xhzRun) { done(); syncAll(); } });
    }
    function startLanguages() {
        cardWord = textOf(document.getElementById("char_sim"));
        fixes = [{}];
        var simple = document.getElementById("char_simple");
        takeFixes(simple, fixes[0]);
        simpleEnglish = textOf(simple && simple.querySelector(".simple-content"));
        // Written over: the field no longer has the shape the deck gave it.
        var title = simple && simple.querySelector(".info-card-title"), own = simple ? textOf(simple) : "";
        if (simple && !simpleEnglish && own && own != "Common Meaning") fixes[0].all = own.replace(/^Common Meaning\s*/, "");
        cardReadings = [].map.call(document.querySelectorAll(".meaning-container"), function (box, i) {
            var pinyin = box.querySelector(".pinyin"), english = box.querySelector(".meaning") || box.appendChild(document.createElement("div"));
            fixes[i] = fixes[i] || {};
            takeFixes(box, fixes[i]);
            // Measure words are Chinese: they stay whatever the language of the rest.
            var measure = english.querySelector(".cl-row"), end = box.insertBefore(document.createElement("div"), english.nextSibling);
            if (measure) end.appendChild(measure);
            var said = pinyin ? pinyin.getAttribute("data-toned") || textOf(pinyin) : "";
            return { box: box, english: english, end: end, pinyin: said, sound: soundOf(said) };
        });
        var kept = String(Persistence.getItem("xhz-language") || ""), many = String(Persistence.getItem("xhz-meanings") || "").split(" ").filter(knownLanguage);
        cardLanguage = knownLanguage(kept) ? kept : knownLanguage(CARD_LANGUAGE) ? CARD_LANGUAGE : deviceLanguage();
        meaningLanguages = many.length ? many : cardLanguage == "en" ? ["en"] : [cardLanguage, "en"];
        var bar = document.querySelector("#char_meaning .meaning-bar");
        if (bar) bar.insertBefore(Object.assign(document.createElement("button"), {
            type: "button", className: "fix-button tappable", innerHTML: menuIcon("edit"),
            onclick: function (e) { e.stopPropagation(); fixMeaning(); }
        }), bar.lastElementChild).setAttribute("data-say-label", ${JSON.stringify(TEXTS.fix)});
        readLanguages();
    }`;

export const LANGUAGE_CSS = `
.menu-note { margin: 8px 0 0; font-size: 13px; color: var(--m-soft); }
#card-language-name { font-weight: 600; }
.xhz-under { opacity: 0.74; font-size: 0.86em; font-weight: 400; }
.meaning.xhz-under { margin-top: 5px; }
.meaning[dir="rtl"] { text-align: right; }
.simple-line.xhz-under { margin-top: 3px; }
.xhz-line[data-lang]::before {
  content: attr(data-lang);
  margin-inline-end: 7px;
  font-size: 0.6em;
  font-weight: 600;
  letter-spacing: 0.04em;
  opacity: 0.65;
}
.bd-def.xhz-line[data-lang]::before { margin-inline-end: 4px; font-size: 0.75em; }
.info-card-title[dir="rtl"], .meaning-bar[dir="rtl"] { text-align: right; }
.xhz-wait .meaning, .xhz-wait .simple-content, .xhz-wait .bd-def, .xhz-wait .info-card-title, .xhz-wait .meaning-title,
.xhz-wait .pos-chip, .xhz-wait .radical-mean, .xhz-wait .cl-label, .xhz-wait #char_freq { visibility: hidden; }
.fix-button {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  margin: -6px 4px -6px auto;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: inherit;
  opacity: 0.55;
  cursor: pointer;
}
.meaning-bar[dir="rtl"] .fix-button { margin: -6px auto -6px 4px; }
.fix-button:hover { opacity: 1; }
.fix-button i { font-size: 17px; }
`;
