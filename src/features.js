// The one feature extractor, used for training and at runtime.
// A missing field gives zeros (or NaN), never a value that looks like evidence.

import { cleanBody, cleanSubject } from "./clean.js";
import { htmlToText, readHtml } from "./html.js";
import { FREEMAIL, hostOf, isIpHost, isOddEnding, linkFacts, registrable } from "./links.js";

export const HASH_BITS = 19;
export const SLOTS = 1 << HASH_BITS;

const BRANDS = ["paypal", "apple", "icloud", "microsoft", "office365", "outlook", "amazon", "google", "netflix", "facebook", "instagram", "whatsapp", "linkedin", "dropbox", "docusign", "adobe", "ebay", "walmart", "dhl", "fedex", "usps", "ups", "chase", "wellsfargo", "bankofamerica", "citibank", "hsbc", "barclays", "santander", "americanexpress", "coinbase", "binance", "metamask", "alipay", "wechat", "steam", "spotify"];

const WORDS = {
	urgency: /\b(?:urgent(?:ly)?|immediate(?:ly)?|act now|expir(?:e|es|ed|ing|ation)|suspend(?:ed)?|within (?:24|48|72)|final (?:notice|warning)|as soon as possible|limited time|last chance|deadline|terminated?|deactivat\w*|restrict(?:ed)?|locked|sofort|dringend|urgente|immédiatement|срочно)\b|立即|紧急|尽快|至急|segera/gi,
	credential: /\b(?:verify your|confirm your|update your|validate your|log ?in to|sign ?in to|your (?:account|password|mailbox|identity)|security (?:alert|check|update)|unusual activity|click (?:here|below)|reset your|re-?activate|konto|kennwort|passwort|mot de passe|contraseña|senha)\b|账户|账号|密码|パスワード|kata sandi/gi,
	money: /[$€£¥₹₽]\s?\d|\b\d[\d.,]{0,20}\s?(?:usd|eur|gbp|dollars?|euros?)\b|\b(?:million|billion|bitcoin|btc|crypto|wire transfer|western union|bank transfer|inheritance|beneficiary|compensation|fund)\b|元|万美元/gi,
	prize: /\b(?:winner|won|lottery|prize|free|gift|bonus|reward|congratulations|selected|claim|guarantee[d]?|risk[- ]free|discount|cheap|offer|casino|viagra|cialis|pharmacy|weight loss|replica|enlarge\w*)\b|中奖|优惠|发票|hadiah/gi,
	greeting: /\bdear (?:customer|user|sir|madam|friend|member|client|valued|beneficiary|account holder)\b|尊敬的/gi,
	optOut: /\b(?:unsubscribe|opt[- ]?out|remove me|se désabonner|abmelden|darse de baja)\b|退订/gi,
};

const RISKY = /\.(?:exe|scr|com|pif|bat|cmd|js|jse|vbs|vbe|wsf|hta|ps1|jar|msi|lnk|iso|img|reg|cpl|apk|docm|xlsm|pptm)$/i;
const ARCHIVE = /\.(?:zip|rar|7z|gz|tgz|arj|ace|cab)$/i;
const MARKUP_FILE = /\.(?:html?|shtml|svg|xhtml)$/i;
const DOCUMENT_THEN = /\.(?:pdf|docx?|xlsx?|txt|jpe?g|png)\.[a-z0-9]{2,4}$/i;
const INVISIBLE = /[­͏؜ᅟᅠ឴឵᠎​-‏‪-‮⁠-⁤⁪-⁯ㅤ﻿ﾠ]/g;
const URL_IN_TEXT = /(?:https?:\/\/|www\.)[^\s<>"'()[\]{}]{2,400}/gi;

export function parseSender(value) {
	const source = String(value ?? "").trim().slice(0, 500);
	const angle = /<([^<>]*)>\s*$/.exec(source);
	const address = (angle ? angle[1] : /[^\s<>",;]+@[^\s<>",;]+/.exec(source)?.[0] ?? "").trim().toLowerCase();
	const name = (angle ? source.slice(0, angle.index) : "").replace(/["']/g, "").trim();
	const at = address.lastIndexOf("@");
	return { name, address, local: at > 0 ? address.slice(0, at) : "", domain: at > 0 ? address.slice(at + 1).replace(/[^a-z0-9.\-\u0080-￿]/g, "") : "" };
}

function fnv(value) {
	let hash = 0x811c9dc5;
	for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193);
	// Mix the high bits down before cutting to the slot count.
	hash ^= hash >>> 15;
	hash = Math.imul(hash, 0x2c1b3c6d);
	return (hash ^ (hash >>> 13)) >>> 0;
}

const count = (text, pattern, most = 20) => {
	let n = 0;
	pattern.lastIndex = 0;
	while (n < most && pattern.exec(text)) n++;
	pattern.lastIndex = 0;
	return n;
};

const CJK = /[぀-ヿ㐀-鿿가-힯]/;

/** Words; runs of Chinese or Japanese, which have no spaces, become pairs of characters. */
function splitWords(text, most) {
	const out = [];
	const pattern = /[\p{L}\p{M}\p{N}$€£%!]+(?:['’.\-_][\p{L}\p{M}\p{N}]+)*/gu;
	let match;
	while (out.length < most && (match = pattern.exec(text))) {
		let word = match[0];
		if (CJK.test(word)) {
			const chars = [...word];
			for (let i = 0; i + 1 < chars.length && out.length < most; i++) out.push(chars[i] + chars[i + 1]);
			continue;
		}
		if (word.length > 30) word = "__long__";
		out.push(word.replace(/\d/g, "0"));
	}
	return out;
}

const prepare = (text) => text.normalize("NFKC").replace(INVISIBLE, "").toLowerCase().replace(URL_IN_TEXT, " __url__ ").replace(/[^\s<>()"']{1,64}@[\w.-]{1,80}/g, " __email__ ");

/** Hashed words, word pairs and four-letter pieces. Returns slot -> the piece that first hit it. */
export function wordPieces(subject, body) {
	const slots = new Map();
	const add = (piece) => {
		const slot = fnv(piece) & (SLOTS - 1);
		if (!slots.has(slot)) slots.set(slot, piece);
	};
	const subjectWords = splitWords(prepare(subject), 40);
	const bodyWords = splitWords(prepare(body), 600);
	for (const [prefix, words] of [["s:", subjectWords], ["b:", bodyWords]]) {
		for (let i = 0; i < words.length; i++) {
			add(prefix + words[i]);
			if (i) add(prefix + words[i - 1] + " " + words[i]);
		}
	}
	let pieces = 0;
	for (const word of [...subjectWords, ...bodyWords]) {
		if (pieces > 350) break;
		if (word.length < 4 || word.startsWith("__") || CJK.test(word)) continue;
		const padded = `^${word}$`;
		for (let i = 0; i + 4 <= padded.length; i++) add("c:" + padded.slice(i, i + 4));
		pieces += padded.length - 3;
	}
	return slots;
}

export const DENSE_NAMES = [
	"links", "link_domains", "link_ip", "link_punycode", "link_shortener", "link_odd_ending", "link_plain_http", "link_userinfo", "link_port", "link_deep_host", "link_long", "link_login_words", "link_free_host", "link_encoded", "link_text_mismatch", "link_other_than_sender", "link_to_sender",
	"reply_to_differs", "reply_to_freemail", "brand_not_domain", "address_in_name", "sender_local_digits", "sender_local_length", "sender_local_vowels", "sender_domain_digits", "sender_domain_hyphens", "sender_domain_depth", "sender_odd_ending", "sender_freemail", "sender_ip_or_puny",
	"text_length", "subject_length", "upper_share", "subject_upper_share", "exclaim", "subject_exclaim", "symbol_share", "digit_share", "urgency_words", "credential_words", "money_words", "prize_words", "generic_greeting", "opt_out_words", "invisible_chars", "mixed_script_words", "styled_letters", "subject_emoji",
	"html_text_share", "html_hidden", "html_tiny_font", "html_images", "html_remote_images", "html_pixels", "html_forms", "html_password_fields", "html_comments", "html_scripts", "html_meta_refresh", "html_only", "html_images_per_text",
	"attachments", "attachment_risky", "attachment_archive", "attachment_markup", "attachment_double_ending",
	"links_only_to_sender", "link_resembles_sender", "sender_domain_bait", "code_without_link",
];

const BAIT = /(?:^|[-.])(?:secure|account|verify|verification|support|billing|login|signin|update|service|online)(?:[-.])/i;

export function extract(email) {
	const sender = parseSender(email.fromAddr);
	const reply = parseSender(email.replyTo);
	let html = String(email.html ?? "").slice(0, 200_000);
	let text = String(email.text ?? "").slice(0, 60_000);
	// Some archives keep markup in the plain-text field.
	if (!html && /<(?:html|body|div|table|a\s|br|p[\s>])/i.test(text) && /<\/[a-z]+>|<br/i.test(text)) {
		html = text;
		text = "";
	}
	const page = html ? readHtml(html) : null;
	const shown = page && page.text ? page.text : text;
	const rawSubject = String(email.subject ?? "").slice(0, 600);
	const subject = cleanSubject(rawSubject);
	const body = cleanBody(shown.replace(/\r/g, ""));

	const urls = new Set();
	if (page) for (const link of page.links) if (hostOf(link.href)) urls.add(link.href.trim());
	for (const source of [body, page ? "" : text]) {
		for (const match of source.matchAll(URL_IN_TEXT)) {
			if (urls.size >= 200) break;
			urls.add(match[0]);
		}
	}
	const link = linkFacts(urls, page?.links ?? [], sender.domain);

	const all = `${rawSubject}\n${body}`.slice(0, 20_000);
	const plain = all.replace(URL_IN_TEXT, " ");
	const letters = count(plain, /\p{L}/gu, 30_000);
	const upper = count(plain, /\p{Lu}/gu, 30_000);
	const subjectLetters = count(subject, /\p{L}/gu, 600);
	const length = Math.max(1, plain.length);
	const normal = plain.normalize("NFKC");

	const compactName = sender.name.normalize("NFKC").toLowerCase().replace(INVISIBLE, "").replace(/[^a-z0-9]/g, "");
	const nameWords = sender.name.toLowerCase().split(/[^a-z0-9]+/);
	const domainCompact = sender.domain.replace(/[^a-z0-9.]/g, "");
	const brand = sender.domain ? BRANDS.find((b) => (b.length > 4 ? compactName.includes(b) : nameWords.includes(b))) : undefined;
	const brandDomain = brand ? registrable(domainCompact).split(".")[0] === brand : true;
	const nameAddress = /@([a-z0-9.-]+\.[a-z]{2,})/i.exec(sender.name)?.[1]?.toLowerCase();

	const attachments = email.attachments ?? [];
	const names = attachments.map((a) => String(a.filename ?? ""));

	const has = (value) => (sender.domain ? value : NaN);
	const fromPage = (value) => (page ? value : NaN);
	const dense = [
		link.links, link.domains, link.ip, link.puny, link.short, link.odd, link.plain, link.at, link.port, link.deep, link.long, link.loginPath, link.freeHost, link.encoded, page ? link.mismatch : NaN, has(link.otherThanSender), has(link.senderLinked),
		reply.domain && sender.domain ? Number(registrable(reply.domain) !== registrable(sender.domain)) : 0,
		reply.domain && sender.domain && reply.domain !== sender.domain ? Number(FREEMAIL.has(reply.domain)) : 0,
		Number(!!brand && !brandDomain),
		Number(!!nameAddress && !!sender.domain && registrable(nameAddress) !== registrable(sender.domain)),
		has(count(sender.local, /\d/g)), has(sender.local.length), has(sender.local ? count(sender.local, /[aeiouy]/g, 60) / sender.local.length : 0),
		has(count(sender.domain, /\d/g)), has(count(sender.domain, /-/g)), has(sender.domain.split(".").length),
		has(Number(isOddEnding(sender.domain))), has(Number(FREEMAIL.has(sender.domain))), has(Number(isIpHost(sender.domain) || sender.domain.includes("xn--") || /[^\x00-\x7f]/.test(sender.domain))),
		Math.log1p(body.length), subject.length, letters ? upper / letters : 0, subjectLetters ? count(subject, /\p{Lu}/gu, 600) / subjectLetters : 0,
		count(plain, /[!！]/g), count(rawSubject, /[!！]/g), count(plain, /[^\p{L}\p{N}\s.,;:'"()-]/gu, 30_000) / length, count(plain, /\d/g, 30_000) / length,
		count(normal, WORDS.urgency), count(normal, WORDS.credential), count(normal, WORDS.money), count(normal, WORDS.prize), count(normal, WORDS.greeting), count(normal, WORDS.optOut),
		count(all, INVISIBLE, 200), count(plain, /\p{Script=Latin}[\p{Script=Cyrillic}\p{Script=Greek}]|[\p{Script=Cyrillic}\p{Script=Greek}]\p{Script=Latin}/gu, 50),
		count(all, /[\u{1D400}-\u{1D7FF}\u{FF21}-\u{FF5A}]/gu, 50), count(rawSubject, /\p{Extended_Pictographic}/gu),
		fromPage(page ? Math.min(1, page.text.length / Math.max(1, html.length - page.unseen)) : 0), fromPage(page?.hidden), fromPage(page?.tinyFont), fromPage(page?.images), fromPage(page?.remoteImages), fromPage(page?.pixels), fromPage(page?.forms), fromPage(page?.passwords), fromPage(page?.comments), fromPage(page?.scripts), fromPage(page?.metaRefresh), fromPage(Number(!text.trim())), fromPage(page ? page.images / (1 + page.text.length / 200) : 0),
		attachments.length,
		names.filter((n) => RISKY.test(n)).length,
		names.filter((n) => ARCHIVE.test(n)).length,
		attachments.filter((a, i) => MARKUP_FILE.test(names[i]) || /text\/html|image\/svg/i.test(String(a.type ?? a.mimeType ?? ""))).length,
		names.filter((n) => DOCUMENT_THEN.test(n) && (RISKY.test(n) || ARCHIVE.test(n) || MARKUP_FILE.test(n))).length,
		has(Number(link.senderLinked > 0 && link.otherThanSender === 0)),
		has(link.resembles),
		has(Number(BAIT.test(sender.domain))),
		Number(link.links === 0 && /(?<![\d.,$€£¥-])\d{4,8}(?![\d.,%-])/.test(body)),
	];
	return { dense, words: wordPieces(subject, body), subject, body };
}

/**
 * A short sketch of a message's visible wording, to tell whether two messages are much alike: the 128 smallest
 * hashes of its word pairs, sorted. Numbers read as zeros. Empty when there are too few words to compare.
 */
export function fingerprint(email) {
	const { subject, body } = extract(email);
	const words = splitWords(prepare(`${subject} ${body}`), 600);
	const pairs = new Set();
	for (let i = 1; i < words.length; i++) pairs.add(fnv(`${words[i - 1]} ${words[i]}`));
	return pairs.size < 8 ? [] : [...pairs].sort((a, b) => a - b).slice(0, 128);
}

export { htmlToText };
