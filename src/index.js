// score(email, { category }) -> { probability, kind, flagged, threshold, reasons, trusted?, category?, categoryProbability? }
// Only subject, text, html, fromAddr, replyTo, attachments, senderVerified and trustedSenders are read; any may be missing.

import { categorize } from "./category.js";
import { extract, fingerprint } from "./features.js";
import { load } from "./model.js";
import { blob, header } from "./model-data.js";
import { reasons } from "./reasons.js";
import { isOnUserList, isTrustedSender } from "./trusted-senders.js";
import { slotValue } from "./vector.js";

export { fingerprint, isTrustedSender };

/** From this probability up, a result carries reasons. */
const DOUBTFUL = 0.5;

let model;

export const threshold = header.threshold;

export function score(email, options) {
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
	// Only wanted mail has a category: the category model never saw unwanted mail.
	const sorted = (kind) => (options?.category === true && kind === "ham" ? categorize(words) : null);
	// A sender on either list is not judged by the model, unless the caller says the sender check failed.
	// The probability stays the model's own.
	if (email.senderVerified !== false && (isTrustedSender(email.fromAddr) || isOnUserList(email.fromAddr, email.trustedSenders))) {
		return { probability, kind: "ham", flagged: false, threshold: header.threshold, reasons: [], trusted: true, ...sorted("ham") };
	}
	const flagged = probability >= header.threshold;
	const kind = !flagged ? "ham" : kindSum * value * header.kindScale + header.kindBias > 0 ? "phishing" : "spam";
	// Reasons also come with a score that leans towards unwanted, so an app that acts on it can say why.
	const doubtful = probability >= DOUBTFUL;
	const contributions = doubtful ? [...words].map(([slot, piece]) => [piece, model.words[slot]]) : [];
	return { probability, kind, flagged, threshold: header.threshold, reasons: reasons(header.features, dense, contributions, doubtful), ...sorted(kind) };
}
