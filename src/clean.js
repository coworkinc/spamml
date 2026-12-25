// Removes traces that say which mail archive a message came from, or when it was
// sent. Runs both in training and at runtime, so the model sees the same text.

const OWNERS = /\b(?:spamassassin|sightings|zzzzason|zzzz|netnoteinc|jmason|taint\.org|enron|ect|hou|houston|vince|kaminski|ena|hpl|corp\.enron|monkey\.org|jose@monkey|untroubled|bruceg?|guenter|ceas(?:-challenge)?|trec|linguist|nazario|em\.ca|uwaterloo|plg|apache|debian|mailman|listinfo|pipermail|hyperkitty|python-list|gnu\.org|list archives?)\b/gi;
const MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";
const DATES = new RegExp(
	`\\b(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\\s+)?(?:\\d{1,2}[\\s-](?:${MONTHS})[a-z]*[\\s,-]+(?:19|20)?\\d{2}|(?:${MONTHS})[a-z]*\\s+\\d{1,2},?\\s+(?:19|20)\\d{2}|\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.](?:19|20)?\\d{2}|(?:19|20)\\d{2})\\b|\\b\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\s*[ap]m\\b)?(?:\\s*[+-]\\d{4})?`,
	"gi",
);
// A line that starts a mailing-list footer: everything from it down is dropped.
const FOOTER = /^(?:-- ?|_{30,}|-{40,}|-{5,}\s*original message\s*-{5,}|to unsubscribe,? (?:e-?mail|from this|send|reply)\b.*|unsubscribe:\s*\S+@\S+.*|you received this (?:message|e-?mail) because.*(?:group|list|subscribed to the).*|-{5,}\s*forwarded by .*)$/i;
const QUOTE_INTRO = /^(?:on .{5,200} wrote:|le .{5,200} a écrit\s*:|am .{5,200} schrieb .{0,100}:|el .{5,200} escribió:|.{0,200}\b(?:wrote|writes|wrote\s*in message.{0,80})\s?:|.{0,20}-{3,}\s*(?:original message|forwarded (?:message|by)).*)$/i;
const ARCHIVE_HEADER = /^(?:message-id|in-reply-to|references|x-[\w-]+|return-path|received|content-type|content-transfer-encoding|mime-version|delivered-to|list-[\w-]+):/i;

export function cleanSubject(subject) {
	return String(subject ?? "")
		.slice(0, 600)
		.replace(/\[[^\][]{0,60}\]/g, " ")
		.replace(/^(?:\s*(?:re|fwd?|aw|wg|sv|antw|rv|tr|回复|转发)\s*(?:\[\d+\])?\s*[:：])+/i, " ")
		.replace(DATES, " ")
		.replace(OWNERS, " ")
		.replace(/\s+/g, " ")
		.trim();
}

export function cleanBody(text) {
	const kept = [];
	let size = 0;
	for (const raw of String(text ?? "").slice(0, 60_000).split("\n")) {
		const line = raw.trim();
		if (FOOTER.test(line) && size > 0) break;
		if (line.startsWith(">") || line.startsWith("|") || QUOTE_INTRO.test(line) || ARCHIVE_HEADER.test(line)) continue;
		kept.push(line);
		size += line.length;
		if (size > 20_000) break;
	}
	return kept.join("\n").replace(/\boriginal message\b/gi, " ").replace(DATES, " ").replace(OWNERS, " ");
}
