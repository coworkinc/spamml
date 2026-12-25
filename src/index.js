// score(email) -> { probability, kind, flagged, threshold, reasons, trusted? }
// Only subject, text, html, fromAddr, replyTo, attachments, senderVerified and trustedSenders are read; any may be missing.

import { extract } from "./features.js";
import { load } from "./model.js";
import { blob, header } from "./model-data.js";
import { reasons } from "./reasons.js";
import { isOnUserList, isTrustedSender } from "./trusted-senders.js";
import { slotValue } from "./vector.js";

export { isTrustedSender };

let model;

export const threshold = header.threshold;

export function score(email) {
	model ??= load(header, blob);
	const { dense, words } = extract(email);
	const value = slotValue(words);
	let wordSum = 0, kindSum = 0;
	for (const slot of words.keys()) {
		wordSum += model.words[slot];
		kindSum += model.kind[slot];
	}
	const wordScore = wordSum * value * header.wordScale + header.wordBias;
	const x = [...dense, wordScore].map(Math.fround);
	const [a, b] = header.platt;
	const probability = 1 / (1 + Math.exp(-(a * model.raw(x) + b)));
	// A sender on either list is not judged by the model, unless the caller says the sender check failed.
	// The probability stays the model's own.
	if (email.senderVerified !== false && (isTrustedSender(email.fromAddr) || isOnUserList(email.fromAddr, email.trustedSenders))) {
		return { probability, kind: "ham", flagged: false, threshold: header.threshold, reasons: [], trusted: true };
	}
	const flagged = probability >= header.threshold;
	const kind = !flagged ? "ham" : kindSum * value * header.kindScale + header.kindBias > 0 ? "phishing" : "spam";
	const contributions = flagged ? [...words].map(([slot, piece]) => [piece, model.words[slot]]) : [];
	return { probability, kind, flagged, threshold: header.threshold, reasons: reasons(header.features, dense, contributions, flagged) };
}
