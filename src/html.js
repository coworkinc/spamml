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

export function htmlToText(source) {
	const body = removeBlocks(removeComments(source).text, "script|style|head|title|template");
	return decodeEntities(
		body
			.replace(/<\/?(?:p|div|br|tr|li|h[1-6]|table|blockquote|ul|ol|hr|center)\b[^<>]*>/gi, "\n")
			.replace(/<\/?(?:td|th)\b[^<>]*>/gi, " ")
			// Inline tags vanish, so "Vi<span></span>agra" reads as one word.
			.replace(/<[a-zA-Z/!?][^<>]*>/g, ""),
	).replace(/[ \t\r\f]+/g, " ").replace(/ ?\n\s*/g, "\n").trim();
}

function attribute(tag, name) {
	const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
	return match ? decodeEntities(match[1] ?? match[2] ?? match[3] ?? "") : "";
}

export function readHtml(html) {
	const comments = removeComments(html);
	const facts = { text: htmlToText(html), links: [], images: 0, remoteImages: 0, pixels: 0, forms: 0, passwords: 0, hidden: 0, tinyFont: 0, comments: comments.count, scripts: 0, metaRefresh: 0, tags: 0 };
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
			facts.links.push({ href, label: htmlToText(inner).slice(0, 200) });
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
