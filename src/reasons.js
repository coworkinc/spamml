// Plain-English reasons to show next to a score. They explain; they do not decide.

const CHECKS = [
	["link_text_mismatch", (v) => v > 0, "A link's text names a different site from where it goes"],
	["link_ip", (v) => v > 0, "A link points to a bare IP address"],
	["link_punycode", (v) => v > 0, "A link uses lookalike characters in its address"],
	["link_userinfo", (v) => v > 0, "A link hides its real address after an @ sign"],
	["link_shortener", (v) => v > 0, "Uses a link shortener"],
	["link_free_host", (v) => v > 0, "Links to a free hosting service"],
	["link_odd_ending", (v) => v > 0, "Links to an unusual domain ending"],
	["brand_not_domain", (v) => v > 0, "The sender name claims a brand its address does not belong to"],
	["address_in_name", (v) => v > 0, "The sender name shows a different email address"],
	["reply_to_freemail", (v) => v > 0, "Replies go to a free mailbox on another domain"],
	["html_password_fields", (v) => v > 0, "Asks for a password inside the message"],
	["html_forms", (v) => v > 0, "Contains a form"],
	["html_hidden", (v) => v > 2, "Contains hidden content"],
	["invisible_chars", (v) => v > 5, "Contains many invisible characters"],
	["mixed_script_words", (v) => v > 0, "Mixes alphabets inside words"],
	["styled_letters", (v) => v > 3, "Uses look-alike styled letters"],
	["attachment_risky", (v) => v > 0, "Has a risky attachment type"],
	["attachment_double_ending", (v) => v > 0, "An attachment hides its real file type"],
	["attachment_markup", (v) => v > 0, "Has a web page attached"],
	["urgency_words", (v) => v > 1, "Pushes you to act quickly"],
	["credential_words", (v) => v > 1, "Talks about your account or password"],
	["money_words", (v) => v > 2, "Talks about money"],
	["prize_words", (v) => v > 2, "Offers prizes or deals"],
];

// Words that say nothing on their own about what a message is.
const COMMON = new Set("a about after all also am an and any are as at be been before being but by can could did do does dear for from had has have he her here him his how i if in into is it its just may me more most my no not now of off on one only or other our out over own please re she should so some such than that the their them then there these they this those through to too under until up us very was we were hello hi hey thanks thank what when where which who why will with would you your yours".split(" "));
const telling = (word) => /\p{L}/u.test(word) && !COMMON.has(word) && (word.length > 2 || /[^\x00-\x7f]/.test(word));

export function reasons(names, dense, contributions, unwanted) {
	const out = [];
	if (unwanted) {
		for (const [name, test, text] of CHECKS) if (test(dense[names.indexOf(name)])) out.push(text);
		const phrases = contributions
			.filter(([piece, value]) => value > 0 && /^[sb]:/.test(piece) && !piece.includes("__") && piece.slice(2).split(" ").every(telling))
			.sort((a, b) => b[1] - a[1])
			.map(([piece]) => piece.slice(2))
			// "account" and "your account" would say the same thing twice.
			.filter((phrase, i, all) => all.indexOf(phrase) === i && !all.slice(0, i).some((earlier) => ` ${earlier} `.includes(` ${phrase} `) || ` ${phrase} `.includes(` ${earlier} `)))
			.slice(0, 3)
			.map((phrase) => `"${phrase}"`);
		if (phrases.length) out.push(`Wording typical of unwanted mail: ${phrases.join(", ")}`);
	}
	return out.slice(0, 6);
}
