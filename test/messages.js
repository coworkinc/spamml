// Invented messages: every combination of a few subjects, bodies, senders and extras.
const subjects = ["Lunch on Friday?", "Your receipt", "URGENT: verify your account now", "You won a prize!!!", "Re: [users] build fails", "ご注文ありがとうございます", "Ihre Rechnung", "账户安全提醒", "Cheap pills, no prescription", ""];
const bodies = [
	{ text: "Shall we meet at noon? The usual place." },
	{ text: "Thanks for your order. Total $24.00. Paid with the card ending 0000." },
	{ text: "Dear customer, your account is suspended. Confirm your password within 24 hours at http://192.0.2.7/login" },
	{ text: "Congratulations, you were selected to claim 1,000,000 USD. Act now, limited time offer. http://prize.example.top/claim" },
	{ html: '<p>Verify your password</p><p><a href="http://192.0.2.7/login">https://www.paypal.com/verify</a></p><form><input type="password"></form>' },
	{ html: '<p>Your invoice is ready.</p><p><a href="https://billing.example.com/i/1">View invoice</a></p><p style="display:none">hidden words</p>' },
	{ text: "验证您的账户密码，请立即点击 http://example.cn/a" },
	{ text: "It works now.\n> old quoted line\n-- \nsignature" },
	{},
];
const senders = ["Alex <alex@example.com>", "PayPal Security <service@secure-update-center.top>", "deals@pharma-4u.xyz", "billing@billing.example.com", ""];
const extras = [{}, { replyTo: "someone@gmail.com" }, { attachments: [{ filename: "invoice.pdf.exe", type: "application/octet-stream" }] }, { attachments: [{ filename: "page.html", mimeType: "text/html" }] }];

export function messages() {
	const out = [];
	for (const [i, subject] of subjects.entries()) {
		for (const [j, body] of bodies.entries()) {
			for (let k = 0; k < 4; k++) out.push({ subject, ...body, fromAddr: senders[(i + j + k) % senders.length], ...extras[k] });
		}
	}
	return out;
}
