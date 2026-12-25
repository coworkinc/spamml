// Link and address facts.

const SHORTENERS = new Set("bit.ly tinyurl.com t.co goo.gl ow.ly is.gd buff.ly rebrand.ly cutt.ly rb.gy shorturl.at t.ly s.id lnkd.in tiny.cc bl.ink v.gd qrco.de".split(" "));
const ODD_ENDINGS = new Set("zip mov top xyz click link work gq tk ml cf ga icu cyou rest buzz monster quest sbs cfd bond loan men date win bid stream download review racing party science faith accountant cricket country kim su ru cn pw ws cc vip shop online site website space fun live".split(" "));
const FREE_HOSTS = /(?:^|\.)(?:web\.app|firebaseapp\.com|weebly\.com|wixsite\.com|blogspot\.com|000webhostapp\.com|herokuapp\.com|github\.io|netlify\.app|vercel\.app|pages\.dev|workers\.dev|r2\.dev|glitch\.me|repl\.co|godaddysites\.com|webflow\.io|appspot\.com|azurewebsites\.net|blob\.core\.windows\.net|storage\.googleapis\.com|amazonaws\.com|ipfs\.io|dweb\.link|forms\.gle|trycloudflare\.com|ngrok\.io|duckdns\.org)$/i;
export const FREEMAIL = new Set("gmail.com yahoo.com hotmail.com outlook.com live.com aol.com mail.com gmx.com gmx.net gmx.de web.de yandex.com yandex.ru mail.ru proton.me protonmail.com icloud.com me.com msn.com qq.com 163.com 126.com sina.com zoho.com yahoo.co.jp yahoo.fr hotmail.fr orange.fr free.fr libero.it rediffmail.com".split(" "));

export function registrable(host) {
	const parts = host.split(".").filter(Boolean);
	if (parts.length <= 2) return parts.join(".");
	const second = parts[parts.length - 2];
	const deep = parts[parts.length - 1].length === 2 && /^(?:co|com|net|org|ac|gov|edu|or|ne|go|sch)$/.test(second);
	return parts.slice(deep ? -3 : -2).join(".");
}

export function hostOf(url) {
	const match = /^\s*(?:(https?):\/\/|(www\.))([^\s/?#<>"'\\]+)/i.exec(url);
	if (!match) return null;
	let authority = match[3];
	const at = authority.lastIndexOf("@");
	const userInfo = at >= 0;
	if (userInfo) authority = authority.slice(at + 1);
	const port = /:(\d{1,5})$/.exec(authority);
	const host = authority.replace(/:\d*$/, "").toLowerCase().replace(/^www\./, "").replace(/[.,;:)\]]+$/, "");
	if (!host) return null;
	return { host, userInfo, port: port ? Number(port[1]) : 0, plain: match[1]?.toLowerCase() === "http" };
}

export const isIpHost = (host) => /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) || /^(?:0x[0-9a-f]+|\d{8,10})$/i.test(host) || host.startsWith("[");
export const isOddEnding = (host) => ODD_ENDINGS.has(host.slice(host.lastIndexOf(".") + 1));

export function linkFacts(urls, anchors, senderDomain) {
	const domains = new Set();
	const f = { links: 0, domains: 0, ip: 0, puny: 0, short: 0, odd: 0, plain: 0, at: 0, port: 0, deep: 0, long: 0, loginPath: 0, freeHost: 0, encoded: 0, mismatch: 0, otherThanSender: 0, senderLinked: 0, resembles: 0 };
	const sender = senderDomain ? registrable(senderDomain) : "";
	const mainName = sender.split(".")[0];
	for (const url of urls) {
		const info = hostOf(url);
		if (!info) continue;
		const { host } = info;
		f.links++;
		domains.add(registrable(host));
		if (isIpHost(host)) f.ip++;
		if (host.includes("xn--") || /[^\x00-\x7f]/.test(host)) f.puny++;
		if (SHORTENERS.has(host)) f.short++;
		if (isOddEnding(host)) f.odd++;
		if (info.plain) f.plain++;
		if (info.userInfo) f.at++;
		if (info.port && info.port !== 80 && info.port !== 443) f.port++;
		if (host.split(".").length >= 4) f.deep++;
		if (url.length > 120) f.long++;
		if (/log-?in|sign-?in|verify|secure|account|update|confirm|password|webscr|banking|wallet/i.test(url)) f.loginPath++;
		if (FREE_HOSTS.test(host)) f.freeHost++;
		if (/%[0-9a-f]{2}.*%[0-9a-f]{2}.*%[0-9a-f]{2}/i.test(url)) f.encoded++;
		if (sender) {
			if (registrable(host) === sender) f.senderLinked++;
			else {
				f.otherThanSender++;
				// acme-verify.com or acme.login.top beside mail from acme.com
				if (mainName.length >= 4 && host.replace(/[0]/g, "o").includes(mainName)) f.resembles++;
			}
		}
	}
	for (const { href, label } of anchors) {
		const target = hostOf(href);
		if (!target) continue;
		const shown = /(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|co|io|bank|gov|de|fr|uk|es|it|ru|cn|jp|br|au|ca|nl|info|biz)\b/i.exec(label);
		if (!shown) continue;
		const named = hostOf(/^https?:|^www\./i.test(shown[0]) ? shown[0] : "http://" + shown[0]);
		if (named && registrable(named.host) !== registrable(target.host)) f.mismatch++;
	}
	f.domains = domains.size;
	return f;
}
