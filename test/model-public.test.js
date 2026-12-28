// The public API, checked with invented messages.
import assert from "node:assert/strict";
import { test } from "node:test";
import { score, threshold } from "../dist/spam-model.js";

test("the result has the documented fields", () => {
	const result = score({ subject: "Lunch on Friday?", text: "Shall we meet at noon?", fromAddr: "Alex <alex@example.com>" });
	assert.deepEqual(Object.keys(result).sort(), ["flagged", "kind", "probability", "reasons", "threshold"]);
	assert.ok(result.probability >= 0 && result.probability <= 1);
	assert.equal(result.threshold, threshold);
	assert.equal(result.flagged, result.probability >= threshold);
	assert.ok(["ham", "spam", "phishing"].includes(result.kind));
	assert.ok(Array.isArray(result.reasons));
});

test("null and missing fields are accepted", () => {
	assert.equal(score({ subject: null, text: null, html: null, fromAddr: null, replyTo: null }).flagged, false);
});

test("very large input is handled", () => {
	const result = score({ text: "word ".repeat(100_000), html: "<p>hello</p>".repeat(50_000) });
	assert.ok(Number.isFinite(result.probability));
});

test("a result that leans towards unwanted says why, without common words", () => {
	const result = score({ subject: "Verify your account now", text: "Your account has been limited. Confirm your password to restore access.", fromAddr: "T <no-reply@tidepool.example>", html: "<p>Your account has been limited. Confirm your password to restore access.</p><a href='https://tidepool.example/v'>Verify</a>" });
	assert.ok(result.probability >= 0.5);
	assert.ok(result.reasons.length);
	assert.ok(!result.reasons.some((reason) => /"(your|been|has|to)"/.test(reason)));
});
