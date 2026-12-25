import assert from "node:assert/strict";
import { test } from "node:test";
import { isTrustedSender, score } from "../dist/spam-model.js";
import { messages } from "./messages.js";

const phish = {
	subject: "Urgent: your account has been suspended",
	text: "Dear customer, your account is suspended. Confirm your password within 24 hours at http://192.0.2.7/login",
	html: '<p>Verify your password</p><p><a href="http://192.0.2.7/login">https://www.paypal.com/verify</a></p>',
};
const from = (fromAddr, extra) => score({ ...phish, fromAddr, ...extra });

test("a verified sender on the list is not flagged, and the probability is the model's own", () => {
	const plain = from("PayPal <service@paypal.com>");
	assert.ok(plain.flagged);
	assert.deepEqual(from("PayPal <service@paypal.com>", { senderVerified: true }), {
		probability: plain.probability, kind: "ham", flagged: false, threshold: plain.threshold, reasons: [], trusted: true,
	});
});

test("without senderVerified the lists do nothing", () => {
	const plain = from("service@paypal.com");
	for (const senderVerified of [undefined, false, "true", 1]) {
		assert.deepEqual(from("service@paypal.com", { senderVerified, trustedSenders: ["paypal.com"] }), plain);
	}
});

test("the built-in list and its notation", () => {
	for (const address of ["noreply@github.com", "NoReply@GitHub.com", "x@mail.github.com", '"Git, Hub" <noreply@github.com>', "noreply@google.com", "a@accounts.google.com"]) assert.ok(isTrustedSender(address), address);
	for (const address of ["someone@google.com", "a@x.accounts.google.com", "a@gmail.com", "a@sendgrid.net"]) assert.equal(isTrustedSender(address), false, address);
});

test("lookalikes stay flagged", () => {
	for (const address of ["service@paypal-login.com", "service@paypal.top", "noreply@github.com.evil.test", "service@notpaypal.com", "paypal.com@evil.test", '"service@paypal.com" <x@evil.test>']) {
		assert.equal(isTrustedSender(address), false, address);
		assert.ok(from(address, { senderVerified: true }).flagged, address);
	}
});

test("the caller's own list", () => {
	const trustedSenders = ["Friend@X.com", " mybank.example "];
	for (const address of ["friend@x.com", "alerts@mybank.example", "a@mail.mybank.example"]) assert.equal(from(address, { senderVerified: true, trustedSenders }).trusted, true, address);
	for (const address of ["other@x.com", "a@notmybank.example", "a@mybank.example.evil.test"]) assert.equal(from(address, { senderVerified: true, trustedSenders }).trusted, undefined, address);
});

test("bad input trusts nobody and does not throw", () => {
	for (const address of [undefined, null, "", "@", "paypal.com", "a@", "@paypal.com", "a@evil.test, b@paypal.com", "a@evil.test b@paypal.com", 7, {}]) {
		assert.equal(isTrustedSender(address), false, String(address));
		if (typeof address === "string" || address == null) assert.equal(from(address, { senderVerified: true }).trusted, undefined, String(address));
	}
	for (const trustedSenders of [null, "evil.test", {}, [null, 7, "", "test", "@evil.test", "*.test", "=evil.test"]]) {
		assert.equal(from("a@evil.test", { senderVerified: true, trustedSenders }).trusted, undefined, JSON.stringify(trustedSenders));
	}
});

test("untrusted mail gets the same result with the new fields", () => {
	for (const message of messages()) assert.deepEqual(score({ ...message, senderVerified: false, trustedSenders: ["example.com"] }), score(message));
});
