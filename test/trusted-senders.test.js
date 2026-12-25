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

test("a listed sender is trusted by default, and the probability is the model's own", () => {
	const plain = from("PayPal <service@paypal.com>", { senderVerified: false });
	assert.ok(plain.flagged);
	assert.equal(plain.trusted, undefined);
	const trusted = { probability: plain.probability, kind: "ham", flagged: false, threshold: plain.threshold, reasons: [], trusted: true };
	for (const extra of [undefined, { senderVerified: true }]) assert.deepEqual(from("PayPal <service@paypal.com>", extra), trusted);
});

test("only the boolean false turns the lists off", () => {
	for (const senderVerified of [undefined, null, true, "false", 0]) assert.equal(from("service@paypal.com", { senderVerified }).trusted, true, String(senderVerified));
	assert.equal(from("service@paypal.com", { senderVerified: false, trustedSenders: ["paypal.com"] }).trusted, undefined);
});

test("capitals, spaces and the form of the body do not matter", () => {
	for (const fromAddr of ["GitHub <noreply@github.com>", "noreply@github.com", "NoReply@GitHub.COM", "  GitHub <noreply@github.com>  ", "  noreply@github.com "]) {
		for (const body of [{ text: "Reset your password" }, { html: "<p>Reset your password</p>" }, { text: "Reset your password", html: "<p>Reset your password</p>" }]) {
			assert.equal(score({ fromAddr, subject: "Reset", ...body }).trusted, true, fromAddr);
		}
	}
});

test("the built-in list and its notation", () => {
	for (const address of ["noreply@github.com", "NoReply@GitHub.com", "x@mail.github.com", '"Git, Hub" <noreply@github.com>', "noreply@google.com", "a@accounts.google.com"]) assert.ok(isTrustedSender(address), address);
	for (const address of ["someone@google.com", "a@x.accounts.google.com", "a@gmail.com", "a@sendgrid.net"]) assert.equal(isTrustedSender(address), false, address);
});

test("lookalikes stay flagged", () => {
	for (const address of ["service@paypal-login.com", "service@paypal.top", "noreply@github.com.evil.test", "service@notpaypal.com", "paypal.com@evil.test", '"service@paypal.com" <x@evil.test>']) {
		assert.equal(isTrustedSender(address), false, address);
		for (const senderVerified of [undefined, true]) assert.ok(from(address, { senderVerified }).flagged, address);
	}
});

test("the caller's own list", () => {
	const trustedSenders = ["Friend@X.com", " mybank.example "];
	for (const address of ["friend@x.com", "alerts@mybank.example", "a@mail.mybank.example"]) {
		for (const senderVerified of [undefined, true]) assert.equal(from(address, { senderVerified, trustedSenders }).trusted, true, address);
		assert.equal(from(address, { senderVerified: false, trustedSenders }).trusted, undefined, address);
	}
	for (const address of ["other@x.com", "a@notmybank.example", "a@mybank.example.evil.test"]) for (const senderVerified of [undefined, true]) assert.equal(from(address, { senderVerified, trustedSenders }).trusted, undefined, address);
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

test("unlisted senders get the same result with or without the new fields", () => {
	for (const message of messages()) {
		for (const senderVerified of [true, false]) assert.deepEqual(score({ ...message, senderVerified, trustedSenders: ["unused.test"] }), score(message));
	}
});
