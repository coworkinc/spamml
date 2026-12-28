// Small HTML reader: visible text plus the few facts the model needs. One pass of
// simple patterns, no DOM, nothing is rendered or fetched.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", euro: "€", pound: "£", yen: "¥", cent: "¢", copy: "©", reg: "®", trade: "™", mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", uuml: "ü", ouml: "ö", auml: "ä", szlig: "ß", ntilde: "ñ", oacute: "ó", iacute: "í", aacute: "á", uacute: "ú", zwnj: "‌", zwj: "‍", shy: "­", middot: "·", bull: "•" };

export function decodeEntities(value) {
	return value.replace(/&(#x?[0-9a-fA-F]{1,7}|[a-zA-Z]{2,8});/g, (all, code) => {
		if (code[0] !== "#") return ENTITIES[code] ?? ENTITIES[code.toLowerCase()] ?? all;
		const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
		return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
	});
}

function removeBlocks(source, names) {
	const open = new RegExp(`<(${names})(?=[\\s>/])`, "gi");
	const lower = source.toLowerCase();
	let out = "", from = 0, match;
	while ((match = open.exec(source))) {
		const end = lower.indexOf(`</${match[1].toLowerCase()}`, open.lastIndex);
		out += source.slice(from, match.index) + " ";
		const close = end < 0 ? -1 : lower.indexOf(">", end);
		from = close < 0 ? source.length : close + 1;
		open.lastIndex = from;
	}
	return out + source.slice(from);
}

function removeComments(source) {
	let out = "", from = 0, count = 0;
	for (;;) {
		const start = source.indexOf("<!--", from);
		if (start < 0) return { text: out + source.slice(from), count };
		const end = source.indexOf("-->", start + 4);
		out += source.slice(from, start);
		count++;
		if (end < 0) return { text: out, count };
		from = end + 3;
	}
}

// Text the reader cannot see is not wording: scams hide friendly paragraphs to water the rest down.
const NONE = /(?:display\s*:\s*none|(?<![-\w])opacity\s*:\s*0(?:\.0{1,4})?(?![.\d%])|(?<![-\w])(?:left|top|text-indent|margin-left|margin-top)\s*:\s*-\d{4})/i;
// A box with no height or width that cuts off what does not fit (how preview lines are hidden).
const NO_BOX = /(?<![-\w])(?:max-height|max-width|height|width)\s*:\s*0(?:px)?(?![.\d%a-z])/i;
const CUT = /overflow\s*:\s*hidden/i;
const SIZE = /(?<![-\w])(?:font-size\s*:\s*|font\s*:\s*[^;0-9]{0,60}(?<=\s|:))(\d{0,4}\.?\d{1,4})\s{0,3}(px|pt|em|rem|%)?/i;
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
// An opening one of these ends an unclosed one of the same name, as in a browser.
const SELF_ENDING = new Set(["p", "li", "tr", "td", "th", "option"]);

/** What a style says about being seen; `undefined` leaves it as the parent has it. */
function styleState(css) {
	const state = {};
	if (NONE.test(css) || (NO_BOX.test(css) && CUT.test(css))) state.gone = true;
	const size = SIZE.exec(css);
	if (size) {
		const n = Number(size[1]);
		// Under 2px or so nobody can read it. A relative size keeps whatever the parent has, unless it is zero.
		if (n === 0) state.tiny = true;
		else if (!size[2] || size[2] === "px" || size[2] === "pt") state.tiny = n < 2;
	}
	const unseen = /(?<![-\w])visibility\s*:\s*(hidden|visible)/i.exec(css);
	if (unseen) state.invisible = unseen[1].toLowerCase() === "hidden";
	if (/(?<![-\w])color\s*:\s*transparent\b/i.test(css)) state.invisible = true;
	return state;
}

/** `.class` and `#id` rules of the message's own style sheets. Rules inside @media and the like are left alone. */
function sheetRules(source) {
	const rules = new Map();
	const sheet = /<style\b[^<>]*>/gi;
	const lower = source.toLowerCase();
	let found, css = "";
	while (css.length < 100_000 && (found = sheet.exec(source))) {
		const end = lower.indexOf("</style", sheet.lastIndex);
		css += source.slice(sheet.lastIndex, end < 0 ? source.length : end);
		if (end < 0) break;
		sheet.lastIndex = end;
	}
	css = css.slice(0, 100_000).replace(/\/\*[\s\S]*?(?:\*\/|$)|<!--|-->/g, "");
	let depth = 0, from = 0, selectors = "", skip = 0;
	for (let i = 0; i < css.length && rules.size < 500; i++) {
		if (css[i] === "{") {
			selectors = css.slice(from, i).trim();
			depth++;
			if (!skip && selectors.startsWith("@")) skip = depth;
			from = i + 1;
		} else if (css[i] === "}") {
			if (!skip && depth) {
				const state = styleState(css.slice(from, i));
				if (Object.keys(state).length) {
					for (const selector of selectors.split(",")) {
						const simple = /^\s*(?:[a-zA-Z][\w-]*)?([.#][\w-]+)\s*$/.exec(selector);
						if (simple) rules.set(simple[1], { ...rules.get(simple[1]), ...state });
					}
				}
			}
			if (skip === depth) skip = 0;
			depth = Math.max(0, depth - 1);
			from = i + 1;
		} else if (css[i] === ";" && !depth) from = i + 1;
	}
	return rules;
}

/** The source without the text inside hidden elements. Tags stay, so lines still break where they did. */
function removeHidden(source, rules) {
	if (!rules.size && !/style|hidden/i.test(source)) return source;
	const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)\b([^<>]*)>/g;
	const stack = [];
	let state = { gone: false, tiny: false, invisible: false };
	let out = "", from = 0, match;
	const hidden = () => state.gone || state.tiny || state.invisible;
	const close = (name) => {
		for (let i = stack.length - 1; i >= 0; i--) {
			if (stack[i].name !== name) continue;
			state = stack[i].before;
			stack.length = i;
			return;
		}
	};
	while ((match = tag.exec(source))) {
		if (!hidden()) out += source.slice(from, match.index);
		out += match[0];
		from = tag.lastIndex;
		const [, closing, rawName, rest] = match;
		const name = rawName.toLowerCase();
		if (closing) {
			close(name);
			continue;
		}
		if (VOID.has(name) || rest.endsWith("/")) continue;
		if (SELF_ENDING.has(name) && stack.at(-1)?.name === name) close(name);
		const own = {};
		if (rules.size) {
			const id = attribute(rest, "id");
			for (const key of attribute(rest, "class").split(/\s+/).slice(0, 20)) Object.assign(own, rules.get(`.${key}`));
			if (id) Object.assign(own, rules.get(`#${id}`));
		}
		if (rest.includes("style")) Object.assign(own, styleState(attribute(rest, "style")));
		if (/(?:^|\s)hidden(?:\s|=|$)/i.test(rest.replace(/"[^"]*"|'[^']*'/g, '""'))) own.gone = true;
		if (stack.length >= 500) continue;
		stack.push({ name, before: state });
		state = { gone: state.gone || !!own.gone, tiny: own.tiny ?? state.tiny, invisible: own.invisible ?? state.invisible };
	}
	return hidden() ? out : out + source.slice(from);
}

const plainText = (source) => {
	const body = source;
	return decodeEntities(
		body
			.replace(/<\/?(?:p|div|br|tr|li|h[1-6]|table|blockquote|ul|ol|hr|center)\b[^<>]*>/gi, "\n")
			.replace(/<\/?(?:td|th)\b[^<>]*>/gi, " ")
			// Inline tags vanish, so "Vi<span></span>agra" reads as one word.
			.replace(/<[a-zA-Z/!?][^<>]*>/g, ""),
	).replace(/[ \t\r\f]+/g, " ").replace(/ ?\n\s*/g, "\n").trim();
};

/** The text a reader can see. */
export function htmlToText(source, rules = sheetRules(source)) {
	return seenText(source, rules).text;
}

/** The visible text, and how many characters of the source were hidden text. */
function seenText(source, rules) {
	const body = removeBlocks(removeComments(source).text, "script|style|head|title|template");
	const seen = removeHidden(body, rules);
	const text = plainText(seen);
	// A message with nothing to see is read as it is, so hiding everything gains nothing.
	return text ? { text, unseen: body.length - seen.length } : { text: plainText(body), unseen: 0 };
}

function attribute(tag, name) {
	const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
	return match ? decodeEntities(match[1] ?? match[2] ?? match[3] ?? "") : "";
}

export function readHtml(html) {
	const comments = removeComments(html);
	const rules = sheetRules(comments.text);
	const facts = { ...seenText(html, rules), links: [], images: 0, remoteImages: 0, pixels: 0, forms: 0, passwords: 0, hidden: 0, tinyFont: 0, comments: comments.count, scripts: 0, metaRefresh: 0, tags: 0 };
	const tag = /<([a-zA-Z][a-zA-Z0-9:-]*)\b([^<>]{0,2000})>/g;
	let match;
	while ((match = tag.exec(comments.text)) && facts.tags < 5000) {
		facts.tags++;
		const name = match[1].toLowerCase();
		const rest = match[2];
		if (rest.includes("style") || rest.includes("hidden")) {
			if (/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?![.\d])|(?:^|\s)hidden(?:\s|=|$)/i.test(rest)) facts.hidden++;
			if (/font-size\s*:\s*[01](?:px|pt)?(?![.\d])/i.test(rest)) facts.tinyFont++;
		}
		if (name === "a" || name === "area") {
			const href = attribute(rest, "href");
			if (!href || facts.links.length >= 200) continue;
			const close = comments.text.indexOf("</", tag.lastIndex);
			const end = close < 0 || close - tag.lastIndex > 400 ? tag.lastIndex + 200 : comments.text.indexOf("</a", tag.lastIndex);
			const inner = comments.text.slice(tag.lastIndex, end < 0 || end - tag.lastIndex > 400 ? tag.lastIndex + 200 : end);
			facts.links.push({ href, label: htmlToText(inner, rules).slice(0, 200) });
		} else if (name === "img") {
			facts.images++;
			if (/^\s*https?:/i.test(attribute(rest, "src"))) facts.remoteImages++;
			if (/^[01](?:px)?$/.test(attribute(rest, "width")) || /^[01](?:px)?$/.test(attribute(rest, "height"))) facts.pixels++;
		} else if (name === "form") facts.forms++;
		else if (name === "input" && /password/i.test(attribute(rest, "type"))) facts.passwords++;
		else if (name === "script" || name === "iframe") facts.scripts++;
		else if (name === "meta" && /refresh/i.test(attribute(rest, "http-equiv"))) facts.metaRefresh++;
	}
	return facts;
}
