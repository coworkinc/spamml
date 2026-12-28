import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanBody, cleanSubject } from "../src/clean.js";
import { DENSE_NAMES, extract, SLOTS } from "../src/features.js";

const value = (email, name) => extract(email).dense[DENSE_NAMES.indexOf(name)];

test("every message gives one number per name", () => {
	for (const email of [{}, { subject: "x", text: "y" }, { html: "<p>hi</p>", fromAddr: "A <a@b.com>" }]) {
		const { dense, words } = extract(email);
		assert.equal(dense.length, DENSE_NAMES.length);
		assert.ok([...words.keys()].every((slot) => slot >= 0 && slot < SLOTS));
	}
});

test("missing fields are neutral", () => {
	const bare = { subject: "hello", text: "see you" };
	assert.ok(Number.isNaN(value(bare, "html_forms")));
	assert.ok(Number.isNaN(value(bare, "sender_freemail")));
	assert.equal(value(bare, "reply_to_differs"), 0);
});

test("link text naming another domain is seen", () => {
	const html = '<a href="http://10.1.2.3/login">www.mybank.com</a>';
	assert.equal(value({ html }, "link_text_mismatch"), 1);
	assert.equal(value({ html }, "link_ip"), 1);
});

test("brand in the name but not in the address", () => {
	assert.equal(value({ fromAddr: "PayPal Support <help@random-mail.top>" }, "brand_not_domain"), 1);
	assert.equal(value({ fromAddr: "PayPal <service@paypal.com>" }, "brand_not_domain"), 0);
});

test("list tags, quotes, footers and dates are removed", () => {
	assert.equal(cleanSubject("Re: [users] build fails 2024-03-01"), "build fails");
	const body = cleanBody("It works now.\n> old quoted line\n-- \nsignature\nTo unsubscribe, e-mail: x@y.z");
	assert.equal(body.trim(), "It works now.");
});

test("attachments", () => {
	const attachments = [{ filename: "invoice.pdf.exe", type: "application/octet-stream" }];
	assert.equal(value({ attachments }, "attachment_risky"), 1);
	assert.equal(value({ attachments }, "attachment_double_ending"), 1);
});

test("hostile input stays quick", () => {
	const start = performance.now();
	extract({ subject: "[".repeat(5000), text: "a@".repeat(30000), html: "<a ".repeat(30000) + "<!--".repeat(1000) + "<style>".repeat(5000), fromAddr: "<".repeat(5000) });
	assert.ok(performance.now() - start < 1500);
});

test("text the reader cannot see is not wording", async () => {
	const { extract } = await import("../src/features.js");
	const body = (html) => extract({ html }).body;
	for (const style of ["display:none", "font-size:0", "color:#fff;font-size:1px", "visibility:hidden", "max-height:0;overflow:hidden", "position:absolute;left:-9999px"]) {
		assert.equal(body(`<div style="${style}">friendly words</div><p>real text</p>`), "real text", style);
	}
	assert.equal(body('<style>.x{display:none}</style><div class="x">friendly</div><p>real</p>'), "real");
	assert.equal(body('<style>@media (max-width:600px){.x{display:none}}</style><div class="x">shown</div>'), "shown");
	assert.equal(body('<table><tr><td style="font-size:0"><div style="font-size:14px">shown</div></td></tr></table>'), "shown");
	assert.equal(body('<div style="display:none">all there is</div>'), "all there is");
});
