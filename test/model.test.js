import assert from "node:assert/strict";
import { test } from "node:test";
import { score, threshold } from "../dist/spam-model.js";

test("an empty message is not flagged", () => {
	assert.equal(score({}).flagged, false);
});

test("an obvious credential phish is flagged", () => {
	const result = score({
		subject: "Urgent: your account has been suspended",
		fromAddr: "PayPal Security <service@secure-update-center.top>",
		html: '<p>Dear customer,</p><p>Your account has been limited. Verify your password within 24 hours or it will be permanently closed.</p><p><a href="http://192.0.2.7/paypal/login">https://www.paypal.com/verify</a></p>',
	});
	assert.ok(result.probability >= threshold, String(result.probability));
	assert.ok(result.reasons.length > 0);
});

test("an obvious pill advert is flagged", () => {
	const result = score({ subject: "Cheap Viagra and Cialis, no prescription", fromAddr: "deals@pharma-4u.xyz", text: "Buy Viagra, Cialis online at 80% discount. No prescription needed! Click here http://cheap-meds.xyz/buy to order now. Free shipping worldwide!!!" });
	assert.ok(result.flagged, String(result.probability));
	assert.equal(result.kind === "ham", false);
});
