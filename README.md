# spamml

A small spam and phishing model for email. You give it a message, it gives back the chance that the message is unwanted.

- No dependencies and no network calls.
- Plain ESM JavaScript for Node 20+, Cloudflare Workers and browsers.
- It reads only the message: subject, text, HTML, From, Reply-To and attachment names and types. It does not check SPF, DKIM, DMARC or blocklists. Keep those.

## Install

```bash
npm install github:coworkinc/spamml#v0.3.0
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

Changed in 0.3.0: listed senders are trusted by default. 0.2.0 needed `senderVerified: true`; 0.1.0 had no list.

## Result

| Field | Meaning |
| --- | --- |
| `probability` | 0 to 1: the chance that the message is unwanted |
| `flagged` | `true` when `probability` is at or above `threshold` |
| `kind` | `"ham"` (not flagged), `"spam"` or `"phishing"` |
| `reasons` | Short plain reasons, at most 6, only when flagged. They can quote a few words from the message |
| `threshold` | The cut-off, about 0.992. Also exported on its own |
| `trusted` | Only present, as `true`, for a sender on a trusted list |

The probability is true for the test mix (about 1 message in 3 unwanted). In a mailbox with less spam, the real chance is lower than the number says.

Use it as one signal. Do not reject or delete mail on this score alone.

## Measured results

These numbers are for the model alone, without trusted senders.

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

- Package code: one 2.6 MB file (849 KB gzipped). The package also carries the source and tests.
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

Third-party licence notices are in `NOTICE`.

Made for [Mailflare](https://github.com/coworkinc/mailflare).

## Benchmarks

spamml's model alone, without trusted senders, against other filters on the same emails. Each cell is **unwanted mail caught** (good mail wrongly flagged).

![Unwanted mail caught by each filter, higher is better](assets/benchmark-quality.png)

![Time to check one email for each filter, lower is better](assets/benchmark-speed.png)

![Space on disk for each filter, lower is better](assets/benchmark-size.png)

| filter | caught, 0.1% target | caught, 0.5% target | caught, default cut-off | newest 3 months, default | median ms | size |
|---|---|---|---|---|---|---|
| spamml 0.1.0 | 90.6% (0.15%) | 96.5% (0.53%) | 80.8% (0.06%) | 85.6% (0.00%) | 0.22 | 844 KB gzipped |
| Mailflare rules | 0.8% (0.05%) | 1.2% (0.11%) | 0.0% (0.00%) | 0.0% (0.00%) | 0.42 | built into Mailflare |
| Mailflare rules + spamml | 81.5% (0.09%) | 81.5% (0.09%) | 0.8% (0.00%) | 1.0% (0.00%) | 0.69 | Mailflare + 844 KB |
| SpamAssassin, as installed | 7.8% (0.06%) | 16.7% (0.28%) | 12.3% (0.18%) | 11.0% (0.00%) | 37 | 227 MB |
| SpamAssassin + word learner | 44.8% (0.11%) | 85.4% (0.49%) | 37.3% (0.08%) | 37.1% (0.00%) | 41 | 227 MB + 164 MB learned words |
| Rspamd, as installed | 3.4% (0.05%) | 7.6% (0.54%) | 31.6% (23.63%) | 19.1% (59.75%) | 1.32 | 268 MB |
| Rspamd, preparation rules off | 7.2% (0.11%) | 11.3% (0.27%) | 6.8% (0.11%) | 4.8% (8.62%) | 1.32 | 268 MB |
| Rspamd + word learner | 43.0% (0.12%) | 69.5% (0.54%) | 81.9% (5.28%) | 55.7% (18.22%) | 2.22 | 268 MB + 95 MB learned words |
| Rspamd + word learner, preparation rules off | 60.3% (0.14%) | 73.5% (0.43%) | 22.0% (0.04%) | 23.2% (1.13%) | 2.22 | 268 MB + 95 MB learned words |
| Bogofilter | 76.9% (0.14%) | 91.7% (0.49%) | 79.8% (0.30%) | 82.9% (0.85%) | 6.23 | 0.3 MB program + 206 MB learned words |
| RoBERTa spam | 38.9% (0.07%) | 63.7% (0.46%) | 90.5% (7.42%) | 81.8% (14.69%) | 97 | 500 MB |
| BERT-tiny Enron | 22.0% (0.21%) | 32.3% (0.55%) | 95.6% (32.97%) | 88.6% (59.18%) | 4.23 | 18 MB |

- "Target" means the cut-off was set on a separate slice of mail to wrongly flag at most that share of good mail. The bracket is what it then flagged.
- "Default" is each filter's own cut-off.
- Test mail: 14,263 unwanted and 16,845 good public emails up to 2024. "Newest 3 months": 598 unwanted and 708 good.
- "Word learner" rows were also taught our training mail.

Phishing only:

| filter | caught, 0.1% target | caught, 0.5% target | caught, default cut-off | median ms | size |
|---|---|---|---|---|---|
| DistilBERT phishing | 37.2% (0.24%) | 65.1% (0.88%) | 88.7% (4.65%) | 46 | 269 MB |
| spamml 0.1.0 | 94.1% (0.15%) | 97.9% (0.53%) | 88.5% (0.06%) | 0.22 | 844 KB gzipped |
| Mailflare rules | 9.7% (0.05%) | 11.4% (0.11%) | 0.0% (0.00%) | 0.42 | built into Mailflare |
| Mailflare rules + spamml | 89.7% (0.09%) | 89.7% (0.09%) | 9.4% (0.00%) | 0.69 | Mailflare + 844 KB |
| SpamAssassin, as installed | 32.4% (0.06%) | 55.6% (0.28%) | 45.4% (0.18%) | 37 | 227 MB |
| SpamAssassin + word learner | 75.5% (0.11%) | 89.0% (0.49%) | 72.0% (0.08%) | 41 | 227 MB + 164 MB learned words |
| Rspamd, as installed | 8.6% (0.05%) | 18.5% (0.54%) | 52.0% (23.63%) | 1.32 | 268 MB |
| Rspamd, preparation rules off | 14.6% (0.11%) | 23.2% (0.27%) | 14.6% (0.11%) | 1.32 | 268 MB |
| Rspamd + word learner | 58.0% (0.12%) | 70.3% (0.54%) | 79.9% (5.28%) | 2.22 | 268 MB + 95 MB learned words |
| Rspamd + word learner, preparation rules off | 78.0% (0.14%) | 86.1% (0.43%) | 59.6% (0.04%) | 2.22 | 268 MB + 95 MB learned words |
| Bogofilter | 74.8% (0.14%) | 92.0% (0.49%) | 78.9% (0.30%) | 6.23 | 0.3 MB program + 206 MB learned words |
| RoBERTa spam | 28.0% (0.07%) | 49.0% (0.46%) | 84.5% (7.42%) | 97 | 500 MB |
| BERT-tiny Enron | 16.6% (0.21%) | 23.9% (0.55%) | 93.2% (32.97%) | 4.23 | 18 MB |

- **These tests favour spamml and Bogofilter.** The test mail comes from the same sources as their training mail, and was already used to measure spamml. No fresh test set exists yet, so this does not show which filter is best.
- **spamml loses on newer mail.** An earlier spamml model, tested on 2025 and later mail at a 0.5% target, caught 83.0%. Bogofilter caught 93.3% and SpamAssassin with a word learner 88.6%.
- **In Mailflare the plugin does not move mail on its own.** It adds at most 40 points and the strictest spam cut-off is 55. With an empty account, rules plus spamml caught 0.8% at that cut-off.
- **Old mail hides live checks.** No blocklists, SPF, DKIM or contacts. Rspamd, SpamAssassin and Mailflare are likely to do better on real incoming mail.
- **Rspamd is shown twice.** Five of its rules react to how the test mail was prepared, not to the message.
- **Ordinary service mail:** spamml flagged 3 of 59 made-up receipts, codes and notices at its own cut-off (Mailflare rules and SpamAssassin as installed flagged none). At the looser 0.5% target cut-off it flagged 21.

Full tables, versions and method: [BENCHMARKS.md](BENCHMARKS.md).

## Licence

MIT (`LICENSE`), except the trusted sender list, which comes from Apache SpamAssassin and Rspamd and is Apache 2.0 (`LICENSE-APACHE-2.0`). See `NOTICE`.
