# spamml

A small spam and phishing model for email. You give it a message, it gives back the chance that the message is unwanted.

- No dependencies and no network calls.
- Plain ESM JavaScript for Node 20+, Cloudflare Workers and browsers.
- It reads only the message: subject, text, HTML, From, Reply-To and attachment names and types. It does not check SPF, DKIM, DMARC or blocklists. Keep those.

## Install

```bash
npm install github:coworkinc/spamml#v0.4.0
```

**Changed in 0.4.0**

- New model, trained on real mail only, in English only. Far fewer false alarms, but it misses much modern phishing. **Do not rely on it alone.** See [Measured results](#measured-results).
- The cut-off `threshold` is about 0.975 (was 0.992). If you compare `probability` to your own number, check it again.
- Hidden text is no longer read as wording.
- `reasons` now come from a probability of 0.5 up, also for mail that is not flagged.
- New: `category` (on request) and `fingerprint(email)`.

## Use

```js
import { score, threshold } from "spamml";

const result = score({
	subject: "Urgent: your account has been suspended",
	fromAddr: "Account Team <service@secure-update-center.top>",
	replyTo: null,
	text: "Verify your password within 24 hours.",
	html: '<a href="http://192.0.2.7/login">https://www.example.com/verify</a>',
	attachments: [{ filename: "notice.html", type: "text/html" }],
});

if (result.flagged) console.log(result.kind, result.reasons);
```

Every field is optional. Only the first 200,000 characters of HTML and 60,000 of text are read.

Text a reader cannot see (`display: none`, a tiny font, a zero-size box and the like) is not read as wording. Visible padding can still water a message down.

`fingerprint(email)` returns up to 128 numbers that sketch the visible wording, so an app can tell that two messages are much alike.

## Trusted senders

The model judges wording, so honest account mail (password resets, bank notices) can be flagged. Mail from a sender on the built-in list, or on your user's own list, is therefore not flagged.

**A From address can be faked, and spamml cannot check it.** An app that receives mail should pass `senderVerified: false` whenever DMARC did not pass (failed or missing). Without it, a forged address on the list is let through.

```js
const result = score({
	fromAddr: "GitHub <noreply@github.com>",
	subject: "Reset your GitHub password",
	text: "...",
	senderVerified: dmarcPassed, // from your own mail server, never from a header the sender could have written
	trustedSenders: ["friend@x.com", "mybank.com"], // optional: this user's own list
});
// with dmarcPassed true: result.trusted === true, result.flagged === false
```

- `senderVerified: false` turns both lists off. `true`, or leaving it out, uses them.
- A trusted result has `trusted: true`, `flagged: false`, `kind: "ham"` and no reasons. `probability` is still the model's own number.
- A domain in `trustedSenders` also covers what is under it. Do not put public mail domains such as `gmail.com` there.
- `isTrustedSender(address)` tells you whether an address is on the built-in list.

Changed in 0.3.0: listed senders are trusted by default.

## Category

```js
const result = score(email, { category: true });
result.category; // "promotions", "updates" or "personal"
```

Only mail that is not flagged gets a category, and only when asked. It also carries `categoryProbability`, 0 to 1. A message with no wording gets neither.

On 956 English emails the category model did not train on, it was right for 88%: it found 94% of promotions, 82% of personal and 77% of updates. The labels it learned from are a first draft made by rules, not checked by hand, and most of the good mail comes from a few inboxes. Treat the category as a hint.

## Result

| Field | Meaning |
| --- | --- |
| `probability` | 0 to 1: the chance that the message is unwanted |
| `flagged` | `true` when `probability` is at or above `threshold` |
| `kind` | `"ham"` (not flagged), `"spam"` or `"phishing"` |
| `reasons` | Short plain reasons, at most 6, when `probability` is 0.5 or more (also when not flagged). They can quote a few words from the message |
| `threshold` | The cut-off, about 0.975. Also exported on its own |
| `trusted` | Only present, as `true`, for a sender on a trusted list |

The probability is true for the test mix (about 1 message in 4 unwanted). In a mailbox with less spam, the real chance is lower than the number says.

Use it as one signal. Do not reject or delete mail on this score alone.

## Measured results

The model alone, without trusted senders.

| Test (each model at its own cut-off) | 0.3.0 | 0.4.0 |
|---|---|---|
| **Better:** false alarms and ordinary mail |  |  |
| Our own inboxes: good mail wrongly flagged | 438 of 679 | 5 of 679 |
| Shop mail: good mail wrongly flagged | 38 of 277 | 0 of 277 |
| PhishPLENS: good mail wrongly flagged | 27 of 68 | 1 of 68 |
| Hand-written ordinary service mail flagged | 3 of 59 | 0 of 59 |
| Old public test: unwanted mail caught | 81.0% | 88.7% |
| Old public test, phishing only: caught | 89.3% | 93.3% |
| **Worse:** modern phishing and spam |  |  |
| Hand-written phishing caught | 35 of 48 | 8 of 48 |
| PhishPLENS: unwanted mail caught | 147 of 191 | 100 of 191 |
| Our own inboxes: unwanted mail caught | 17 of 21 | 6 of 21 |
| Newest public mail (2025 and 2026): caught | 86.4% | 85.2% |
| Old public test: good mail wrongly flagged | 0.06% | 0.10% |

- **In short:** 0.4.0 raises far fewer false alarms than 0.3.0 and misses much modern phishing.
- The test mail was used before, for earlier versions, so it is not fresh. The inbox, shop, PhishPLENS and hand-written sets are small: read them as rough.
- The newest public mail is from the same time and sources as part of the training mail (look-alikes left out).
- The 0.3.0 column is its model with 0.4.0's text reading. The published 0.3.0 build gives nearly the same counts ([BENCHMARKS.md](BENCHMARKS.md)).
- Earlier results for newer mail than the training data, and for sources left out of training, were for older models and were not measured again.

## Weak spots

- **Modern phishing.** Much of it gets through.
- **Languages:** only English is trained. Other languages are weaker and hardly tested: of 24 hand-written phishing emails in other languages, 0.4.0 caught 1 (0.3.0: 15).
- **The good mail in training is mostly mailing lists and old office mail.** Only about 3 in 100 are personal, shop or modern inbox mail. Your false alarms may differ.
- **Receipts, sign-in codes and notices** are no longer trained on made-up examples, and the real mail used has little of this kind that can be checked.
- **Labels in the public data are imperfect.**
- **Image-only mail** gives it very little to read.
- **Attackers adapt.** It needs retraining with newer mail from time to time.

## Size and speed

- Package code: one 2.7 MB file (908 KB gzipped). The package also carries the source and tests.
- The weights load on the first message, so that one is slower (about 32 ms, loading the file included).
- After that: median 0.27 ms per message, 95th percentile 1.8 ms (Node, Apple M1 laptop).

## How it was made

A word model (hashed words, word pairs and four-letter pieces) and a set of boosted decision trees over 70 hand-built facts such as link and sender checks. A second small word model tells spam from phishing. Training used 256,165 real English emails, 85,765 of them unwanted. No made-up mail. The package holds only hashed weights, tree numbers and feature names: no message text or addresses.

## Credits

Training data:

| Source | Terms |
| --- | --- |
| Al-Subaiey et al., Zenodo 8339691 (TREC 05/06/07, CEAS 08, Enron, SpamAssassin, Ling, Nazario, Nigerian) | CC BY 4.0 |
| SpamAssassin public corpus | public corpus |
| Bruce Guenter's spam archive, untroubled.org | free use, credit asked |
| Jose Nazario's phishing corpus, monkey.org | CC BY 4.0 |
| Enron email dataset, CMU | public research dataset |
| Lee Cheng Wei, [message-corpus](https://github.com/cw-l/message-corpus) | MIT |
| A public set of brand marketing mail | GPL-3.0 |
| Panza personal mail | described as for research |
| Public list archives: Apache (to 2026), Python, GNU, Debian, Fedora, OpenStack, oVirt, freedesktop, Ubuntu, OpenStreetMap, OSGeo (test only) | publicly readable, no open licence: authors keep their rights. Not redistributed |
| Our own inboxes | private, not shared |
| PhishPLENS | testing only |

Third-party licence notices are in `NOTICE`.

Made for [Mailflare](https://github.com/coworkinc/mailflare).

## Benchmarks

Each model alone, without trusted senders, against other filters on the same emails. Each cell is **unwanted mail caught** (good mail wrongly flagged).

![Unwanted mail caught by each filter, higher is better](assets/benchmark-quality.png)

![Time to check one email for each filter, lower is better](assets/benchmark-speed.png)

![Space on disk for each filter, lower is better](assets/benchmark-size.png)

| filter | caught, 0.1% target | caught, 0.5% target | caught, default cut-off | newest public mail, default | median ms | size |
|---|---|---|---|---|---|---|
| spamml 0.3.0 | 90.9% (0.15%) | 97.0% (0.66%) | 81.0% (0.06%) | 86.4% (0.00%) | 0.24 | 849 KB gzipped |
| spamml 0.4.0 | 92.9% (0.26%) | 96.9% (0.71%) | 88.7% (0.10%) | 85.2% (0.00%) | 0.27 | 908 KB gzipped |
| Mailflare rules | 0.8% (0.05%) | 1.0% (0.10%) | 0.0% (0.00%) | 0.0% (0.00%) | 0.40 | built into Mailflare |
| Mailflare rules + spamml 0.4.0 | 88.9% (0.10%) | 94.1% (0.33%) | 88.7% (0.10%) | 85.2% (0.00%) | 0.71 | Mailflare + 908 KB |
| SpamAssassin, as installed | 8.7% (0.10%) | 15.4% (0.24%) | 13.3% (0.20%) | 13.6% (0.00%) | 32 | 251 MB |
| SpamAssassin + word learner | 44.0% (0.15%) | 85.7% (0.45%) | 39.1% (0.12%) | 40.2% (0.00%) | 36 | 251 MB + 189 MB learned words |
| Rspamd, as installed | 3.0% (0.05%) | 7.0% (0.51%) | 29.7% (22.66%) | 18.0% (39.84%) | 1.21 | 285 MB |
| Rspamd, preparation rules off | 6.5% (0.10%) | 10.5% (0.27%) | 6.1% (0.10%) | 4.8% (0.24%) | 1.21 | 285 MB |
| Rspamd + word learner | 50.3% (0.08%) | 67.0% (0.61%) | 80.5% (4.24%) | 74.5% (4.58%) | 1.65 | 285 MB + 97 MB learned words |
| Rspamd + word learner, preparation rules off | 61.3% (0.13%) | 71.3% (0.43%) | 22.6% (0.03%) | 42.8% (0.00%) | 1.65 | 285 MB + 97 MB learned words |
| Bogofilter | 77.9% (0.13%) | 92.9% (0.62%) | 81.7% (0.34%) | 86.8% (0.00%) | 5.07 | 0.3 MB program + 180 MB learned words |
| RoBERTa spam | 42.2% (0.06%) | 70.0% (0.49%) | 90.6% (7.12%) | 81.3% (1.41%) | 71 | 500 MB |
| BERT-tiny Enron | 24.7% (0.20%) | 36.4% (0.54%) | 95.6% (32.87%) | 88.0% (57.70%) | 1.53 | 18 MB |

- "Target" means the cut-off was set on a separate slice of mail to wrongly flag at most that share of good mail. The bracket is what it then flagged.
- "Default" is each filter's own cut-off.
- Test mail: 12,500 unwanted and 17,170 good public emails up to 2024. "Newest public mail": 689 unwanted and 851 good.
- "Word learner" rows and Bogofilter were also taught 0.4.0's training mail.

Phishing only (old public test):

| filter | caught, 0.1% target | caught, 0.5% target | caught, default cut-off | median ms | size |
|---|---|---|---|---|---|
| DistilBERT phishing | 39.3% (0.23%) | 66.9% (0.86%) | 89.3% (4.36%) | 35 | 269 MB |
| spamml 0.3.0 | 94.8% (0.15%) | 98.4% (0.66%) | 89.3% (0.06%) | 0.24 | 849 KB gzipped |
| spamml 0.4.0 | 95.4% (0.26%) | 97.6% (0.71%) | 93.3% (0.10%) | 0.27 | 908 KB gzipped |
| Mailflare rules | 9.0% (0.05%) | 10.6% (0.10%) | 0.0% (0.00%) | 0.40 | built into Mailflare |
| Mailflare rules + spamml 0.4.0 | 93.7% (0.10%) | 96.4% (0.33%) | 93.3% (0.10%) | 0.71 | Mailflare + 908 KB |
| SpamAssassin, as installed | 35.5% (0.10%) | 52.2% (0.24%) | 47.6% (0.20%) | 32 | 251 MB |
| SpamAssassin + word learner | 74.9% (0.15%) | 88.5% (0.45%) | 73.9% (0.12%) | 36 | 251 MB + 189 MB learned words |
| Rspamd, as installed | 8.8% (0.05%) | 18.8% (0.51%) | 52.8% (22.66%) | 1.21 | 285 MB |
| Rspamd, preparation rules off | 14.2% (0.10%) | 23.0% (0.27%) | 14.2% (0.10%) | 1.21 | 285 MB |
| Rspamd + word learner | 62.5% (0.08%) | 72.8% (0.61%) | 83.6% (4.24%) | 1.65 | 285 MB + 97 MB learned words |
| Rspamd + word learner, preparation rules off | 83.4% (0.13%) | 90.1% (0.43%) | 58.4% (0.03%) | 1.65 | 285 MB + 97 MB learned words |
| Bogofilter | 71.9% (0.13%) | 93.1% (0.62%) | 79.3% (0.34%) | 5.07 | 0.3 MB program + 180 MB learned words |
| RoBERTa spam | 28.8% (0.06%) | 51.6% (0.49%) | 84.5% (7.12%) | 71 | 500 MB |
| BERT-tiny Enron | 17.6% (0.20%) | 25.4% (0.54%) | 93.0% (32.87%) | 1.53 | 18 MB |

- **These tests favour spamml and Bogofilter.** The test mail comes from the same sources as their training mail, and was already used to measure spamml. This does not show which filter is best.
- **On newer mail spamml is not ahead.** At a 0.5% target on the newest public mail: 0.4.0 caught 94.5%, 0.3.0 96.8%, Bogofilter 95.2%.
- **In Mailflare** a message that spamml flags gets 90 points from the plugin, above the strictest spam cut-off (55), so it goes to Spam. Measured with an empty account.
- **Old mail hides live checks.** No blocklists, SPF, DKIM or contacts. Rspamd, SpamAssassin and Mailflare are likely to do better on real incoming mail.
- **Rspamd is shown twice.** Five of its rules react to how the test mail was prepared, not to the message.

Full tables, versions and method: [BENCHMARKS.md](BENCHMARKS.md).

## Licence

MIT (`LICENSE`), except the trusted sender list, which comes from Apache SpamAssassin and Rspamd and is Apache 2.0 (`LICENSE-APACHE-2.0`). See `NOTICE`.
