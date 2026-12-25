# spamml

A small spam and phishing model for email. You give it a message, it gives back the chance that the message is unwanted.

- No dependencies and no network calls.
- Plain ESM JavaScript for Node 20+, Cloudflare Workers and browsers.
- It reads only the message: subject, text, HTML, From, Reply-To and attachment names and types. It does not check SPF, DKIM, DMARC, blocklists or your contacts. Keep those.

## Install

```bash
npm install github:coworkinc/spamml#v0.1.0
```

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

## Result

| Field | Meaning |
| --- | --- |
| `probability` | 0 to 1: the chance that the message is unwanted |
| `flagged` | `true` when `probability` is at or above `threshold` |
| `kind` | `"ham"` (not flagged), `"spam"` or `"phishing"` |
| `reasons` | Short plain reasons, at most 6, only when flagged. They can quote a few words from the message |
| `threshold` | The cut-off, about 0.992. Also exported on its own |

The probability is true for the test mix (about 1 message in 3 unwanted). In a mailbox with less spam, the real chance is lower than the number says.

Use it as one signal. Do not reject or delete mail on this score alone.

## Measured results

"Caught" is the share of unwanted mail that was flagged. "Flagged" for good mail means false alarms.

| Test | Result | Target | |
| --- | --- | --- | --- |
| Public test set, cut set so 0.1% of good mail is flagged: caught | 87.19% | at least 95% | **missed** |
| Same set at the shipped cut: good mail flagged / caught | 0.06% / 80.57% | at most 0.1% flagged | met |
| 59 hand-written ordinary service emails: flagged | 3 of 59 | at most 1 | **missed** |
| Mail newer than the training data (an earlier model trained without it): caught at 0.5% flagged | 84.66% | at least 85% | **missed** |
| Newest three months, spam only: caught | 85.90% of 766 (0 of 1,065 good flagged) | at least 85% | met |

On the third row: the three were an invoice notice, a Japanese order confirmation and a "Verify your email" message.

At the shipped cut, the same earlier model caught only 55.98% of the newer mail.

Sources left out of training entirely are much harder: from 54% to 93% of unwanted mail caught (at the cut used for each run), and up to 1.9% of good mail flagged. The exception: on one set of AI-written mail, 38.66% of the good mail was flagged.

## Weak spots

- **Receipts, sign-in codes and notices** rest mostly on made-up training mail and cannot be checked against public data.
- **The good mail in training is mostly mailing lists and office mail from about 2000.** Expect more false alarms on real personal and shop mail than the table shows.
- **Labels in the public data are imperfect.** Some "good" mail there is plainly spam.
- **Recent phishing** is thinly covered.
- **Newest-mail numbers** come almost entirely from one spam source.
- **Languages:** mostly English. Other languages rest largely on made-up mail.
- **Image-only mail** gives it very little to read.
- **Attackers adapt.** It needs retraining with newer mail from time to time.

## Size and speed

- Package code: one 2.5 MB file (844 KB gzipped). The package also carries the source and tests.
- The weights load on the first message, which is the slow one (slowest seen: 116 ms).
- After that: median 0.25 ms per message, 95th percentile 0.94 ms (Node, one laptop).

## How it was made

A word model (hashed words, word pairs and four-letter pieces) and a set of boosted decision trees over 70 hand-built facts such as link and sender checks. A second small word model tells spam from phishing. Training used about 290,000 messages, about 9% of them made up. The package holds only hashed weights, tree numbers and feature names: no message text or addresses.

## Credits

Training data:

| Source | Terms |
| --- | --- |
| Al-Subaiey et al., Zenodo 8339691 (TREC 05/06/07, CEAS 08, Enron, SpamAssassin, Ling, Nazario, Nigerian) | CC BY 4.0 |
| SpamAssassin public corpus | public corpus |
| Bruce Guenter's spam archive, untroubled.org | free use, credit asked |
| Jose Nazario's phishing corpus, monkey.org | CC BY 4.0 |
| Enron email dataset, CMU | public research dataset |
| Public list archives: Apache, Python, GNU, Debian, Fedora, OpenStack, oVirt, freedesktop, Ubuntu, OpenStreetMap, OSGeo (test only) | publicly readable archives, used for training and testing only, not redistributed |
| Dizzzy0x00/LLMGen-Phishing-Email-Dataset | Apache 2.0 |
| Febriyansyah/phishing-emails-multilingual | MIT |
| Our own made-up service and office mail, 12 languages | own work |

The tree packing and evaluation follow [webxtract](https://github.com/taehnkim/webxtract) (MIT). See `NOTICE`.

Made for [Mailflare](https://github.com/coworkinc/mailflare).

## Benchmarks

Results pending.

## Licence

MIT. See `LICENSE` and `NOTICE`.
