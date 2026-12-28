import assert from "node:assert/strict";
import { test } from "node:test";
import { score } from "../src/index.js";

const sale = { subject: "New arrivals this week", fromAddr: "Shop <news@shop.example>", text: "See the new colours in our autumn collection. Visit the store or browse online." };

test("a category is returned only when asked for", () => {
	assert.equal("category" in score(sale), false);
	const { category, categoryProbability, ...rest } = score(sale, { category: true });
	assert.deepEqual(rest, score(sale));
	assert.equal(category, "promotions");
	assert.ok(categoryProbability > 1 / 3 && categoryProbability <= 1);
});

test("flagged mail and empty mail have no category", () => {
	const phish = { subject: "Urgent: your account has been suspended", fromAddr: "Account Team <service@secure-update-center.top>", text: "Verify your password within 24 hours or your account will be closed.", html: '<a href="http://192.0.2.7/login">https://www.paypal.com/verify</a>' };
	const flagged = score(phish, { category: true });
	assert.equal(flagged.flagged, true);
	assert.equal("category" in flagged, false);
	assert.equal("category" in score({}, { category: true }), false);
});
