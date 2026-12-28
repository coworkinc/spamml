# Benchmarks

spamml 0.4.0 and 0.3.0 against other spam filters on the same emails. Summary and limits: the README.

**Read this first.**

- 0.4.0 raises far fewer false alarms than 0.3.0 but misses much modern phishing.
- These tests favour spamml 0.4.0 and Bogofilter: their training mail came from the same sources as most of the test mail. So did the word learners added to SpamAssassin and Rspamd.
- The test mail was used before, to report earlier versions. It is not fresh.
- The free AI models may have trained on some of the public sets used here. We did not check which.
- Old archived mail cannot be checked for SPF, DKIM or blocklists. Rspamd, SpamAssassin and Mailflare are likely to do better on live mail than here.

## Entrants

| Entry | Version | Setup |
|---|---|---|
| spamml 0.4.0 | `dist/spam-model.js` SHA-256 `f7531bc4df529d49738a04cc3d73a4a50231bb1c6d3512b108d1d17def8633fd` | the published build |
| spamml 0.3.0 | its model, built with 0.4.0's text reading code (SHA-256 `eeeb4ae68991736a9578cf91aa8079707f415aac3a2e0a17d393c3f3dab94cfe`) | see below |
| Mailflare rules | built copy of 2026-12-26, files SHA-256 `b799d1dc5b46d75a9bee13b4570a887475c94c1cca1d3b96d79b6e5f9faa7fa2` | empty account: no contacts, reputation, learning or blocklists |
| Mailflare rules + spamml 0.4.0 | same, with the `email-spamml` plugin in "score" mode | a flagged message gets 90 points, a doubtful one 45, 25 or 15, an ordinary one -8 |
| SpamAssassin | 4.0.1 (Debian package 4.0.1-5), rules update 1942706 | Docker image from `debian:trixie-slim` (`sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979`); local tests only (`-L`); auto-learning off |
| Rspamd | 4.3.4 (reports `4.3.4-dev`, git 861c9d40d), Redis 8.0.2 | official image `rspamd/rspamd@sha256:c153d32e63c872db3541c666edc5768b95c3b9a0585264126fd45e9bf8915cf8`; its own lists fetched when the image was built; network modules off (blocklists, fuzzy check, SPF, DKIM, DMARC, ARC and others) |
| Bogofilter | 1.2.5 (Homebrew, SQLite) | default settings, trained by us |
| RoBERTa spam | `mshenoda/roberta-spam` at `d0544d2a`, MIT, weights SHA-256 `fc4dbd430cc98939502e52d1c197928d6fda34e52dddfd6f60d957e2259f4e8a` | as published |
| BERT-tiny Enron | `mrm8488/bert-tiny-finetuned-enron-spam-detection` at `2f5580bf`, Apache 2.0, weights SHA-256 `5bb627b957b5b18231130f3c17d8ec5d25298de59116c7a6d6fa3fb675522f53` | as published |
| DistilBERT phishing | `cybersectony/phishing-email-detection-distilbert_v2.4.1` at `6724dec1`, Apache 2.0, weights SHA-256 `42e571f4e66cc6e34f949ebbcc61d7d2299fbfda29d2ebbbcfe11225133e6e71` | as published; phishing outputs 1 and 3 counted |

Word learners were taught exactly the training messages of spamml 0.4.0: 256,165 (85,765 unwanted). No test or tuning mail. Rspamd's learner decides for itself what to store: it stored 22,741 unwanted and 23,954 good messages. SpamAssassin stored 85,756 and 170,400.

## The 0.3.0 column

The tables use the 0.3.0 model with the text reading of 0.4.0 (which skips hidden text). The published 0.3.0 build (SHA-256 `0aa79dad09441a3cfb1f544d5e9c8b5a16136467c24ca647ce61b0e9a34d87f2`) on the same mail, at its own cut-off:

| count | as in the tables | published 0.3.0 |
|---|---|---|
| Our own inboxes: good flagged (of 679) | 438 | 429 |
| PhishPLENS: good flagged (of 68) / caught (of 191) | 27 / 147 | 26 / 146 |
| Newest public mail: caught (of 689) | 595 | 593 |
| Hand-written check, good mail flagged (of 48) | 11 | 9 |
| Old test, shop mail, service mail, hand-written phishing, inbox unwanted | | same |

## Hand-written check

48 good and 48 phishing messages, written by hand in several languages. Flagged at each model's own cut-off.

| | 0.3.0 | 0.4.0 |
|---|---|---|
| Good mail flagged | 11 of 48 | 0 of 48 |
| Phishing caught, all | 35 of 48 | 8 of 48 |
| Phishing caught, English | 20 of 24 | 7 of 24 |
| Phishing caught, other languages | 15 of 24 | 1 of 24 |

## Mail no model trained on

A small extra set: 38 spam from November and December 2026 and 1,040 list emails. Neither model flagged any of the list mail. Spam caught: 0.3.0 33, 0.4.0 30. It may have been looked at while 0.4.0 was chosen.

## What each filter was given

- spamml and the AI models: subject, text, HTML, From, Reply-To and attachment names (the AI models: subject and visible text).
- Rspamd, SpamAssassin, Bogofilter and Mailflare rules: raw messages. Of 39,901 messages, 5,484 are originals with their `Received` headers, 2,749 are list-archive originals without them, and 31,668 were rebuilt. Originals were used with archive, list and earlier-filter headers removed. Missing `Date`, `To` or `Message-ID` were added.
- The word learners were taught from rebuilt messages for every training email, so that archive headers could not give the answer away.
- Attachments are empty parts with only their name and type.

The AI models read at most 512 tokens. Cut short: RoBERTa 10,455, BERT-tiny 9,915, DistilBERT 9,915 of 39,901 messages.

## Rspamd and the way the mail was prepared

Some Rspamd rules react to how this benchmark had to prepare old mail, not to the message. On good mail it flagged, the usual ones were:

- `REPLYTO_EQ_TO_ADDR` (5 points): common on mailing-list mail once the `List-*` headers are removed.
- `HFILTER_HOSTNAME_UNKNOWN` (2.5): no sending server is known.
- `DATE_IN_PAST` (1): the mail is old.
- `MID_RHS_MATCH_TO` (1): the added `Message-ID` uses the same domain as the added `To`.
- `MISSING_FROM` (2): the public set has no sender.

With the threshold at 6, this alone can push good mail over it. So the tables also show Rspamd with the points of exactly these five rules left out ("preparation rules off"). This was decided after seeing the first results. SpamAssassin was not adjusted: as installed it flagged little good mail.

## Test sets

| Set | Good | Unwanted | What it is |
|---|---|---|---|
| Old public test | 17,170 | 12,500 | public mail up to 2024, held out by groups of near-copies |
| Newest public mail | 851 | 689 | 2025 and 2026; good mail is all mailing lists, unwanted almost all one spam archive |
| Our own inboxes | 679 | 21 | recent real mail, not shared |
| Shop mail | 277 | 0 | marketing mail |
| PhishPLENS | 68 | 191 | public phishing and spam set |

The cut-offs for "target" columns come from a separate part of the old public mail (about 20%).

**Leak check.** No scored message shares a row or a near-copy group with the training mail. A second check from the text found look-alikes, left out of every table: 253 from the old test (45 with the same words) and 4 from the newest mail.

## How to read the tables

- Each cell: **unwanted mail caught** (good mail wrongly flagged), then the 95% range of the caught figure, from resampling groups of near-copies. Small sets give wide ranges.
- A message is flagged only above the cut-off, and equal scores are never split.
- Default cut-offs: spamml 0.4.0 0.975, spamml 0.3.0 0.992, Mailflare 55 ("strict"), SpamAssassin 5.0, Rspamd 6 ("add header"), Bogofilter 0.99, AI models their most likely label.
- The 0.1% column is left out where there are fewer than 5,000 good messages.
- AUC: 1.0 is perfect ranking. "Failed" messages count as not flagged.

## Old public test (2024 and earlier)

17,170 good, 12,500 bad.

| filter | 0.1% target | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|---|
| spamml 0.4.0 | **92.9%** (0.26%)<br>92.3 to 93.6 | **96.9%** (0.71%)<br>96.5 to 97.3 | **98.1%** (1.34%)<br>97.8 to 98.4 | **88.7%** (0.10%)<br>87.8 to 89.6 | 0.9985 | 0 |
| spamml 0.3.0 | **90.9%** (0.15%)<br>90.1 to 91.7 | **97.0%** (0.66%)<br>96.7 to 97.4 | **98.2%** (1.31%)<br>97.9 to 98.5 | **81.0%** (0.06%)<br>79.8 to 82.3 | 0.9988 | 0 |
| Mailflare rules | **0.8%** (0.05%)<br>0.6 to 1.0 | **1.0%** (0.10%)<br>0.9 to 1.3 | **1.9%** (0.58%)<br>1.5 to 2.3 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.5017 | 0 |
| Mailflare rules + spamml 0.4.0 | **88.9%** (0.10%)<br>88.0 to 89.9 | **94.1%** (0.33%)<br>93.6 to 94.7 | **97.5%** (1.15%)<br>97.2 to 97.9 | **88.7%** (0.10%)<br>87.8 to 89.6 | 0.9868 | 0 |
| SpamAssassin, as installed | **8.7%** (0.10%)<br>7.8 to 9.5 | **15.4%** (0.24%)<br>14.1 to 16.9 | **19.9%** (0.53%)<br>18.3 to 21.6 | **13.3%** (0.20%)<br>12.1 to 14.6 | 0.6846 | 0 |
| SpamAssassin + word learner | **44.0%** (0.15%)<br>41.5 to 46.1 | **85.7%** (0.45%)<br>84.7 to 86.6 | **89.3%** (0.73%)<br>88.5 to 90.0 | **39.1%** (0.12%)<br>36.5 to 41.5 | 0.9943 | 0 |
| Rspamd, as installed | **3.0%** (0.05%)<br>2.6 to 3.4 | **7.0%** (0.51%)<br>6.2 to 7.8 | **9.3%** (0.91%)<br>8.4 to 10.3 | **29.7%** (22.66%)<br>27.8 to 31.5 | 0.4879 | 0 |
| Rspamd, preparation rules off | **6.5%** (0.10%)<br>5.9 to 7.2 | **10.5%** (0.27%)<br>9.4 to 11.7 | **15.4%** (1.07%)<br>13.9 to 17.0 | **6.1%** (0.10%)<br>5.5 to 6.8 | 0.5110 | 0 |
| Rspamd + word learner | **50.3%** (0.08%)<br>47.5 to 52.8 | **67.0%** (0.61%)<br>65.2 to 68.8 | **76.2%** (1.14%)<br>74.8 to 77.6 | **80.5%** (4.24%)<br>79.3 to 81.7 | 0.9717 | 0 |
| Rspamd + word learner, preparation rules off | **61.3%** (0.13%)<br>58.6 to 63.6 | **71.3%** (0.43%)<br>69.4 to 73.0 | **75.3%** (0.98%)<br>73.7 to 76.7 | **22.6%** (0.03%)<br>20.6 to 24.7 | 0.9855 | 0 |
| Bogofilter | **77.9%** (0.13%)<br>76.6 to 79.4 | **92.9%** (0.62%)<br>92.3 to 93.6 | **95.8%** (1.15%)<br>95.4 to 96.3 | **81.7%** (0.34%)<br>80.5 to 82.9 | 0.9976 | 0 |
| RoBERTa spam | **42.2%** (0.06%)<br>39.4 to 45.4 | **70.0%** (0.49%)<br>68.2 to 72.3 | **77.9%** (1.22%)<br>76.4 to 79.6 | **90.6%** (7.12%)<br>89.6 to 91.6 | 0.9765 | 0 |
| BERT-tiny Enron | **24.7%** (0.20%)<br>22.8 to 27.0 | **36.4%** (0.54%)<br>33.9 to 39.2 | **47.8%** (1.01%)<br>45.2 to 50.6 | **95.6%** (32.87%)<br>95.2 to 96.1 | 0.9408 | 0 |

## Newest public mail

851 good, 689 bad.

| filter | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|
| spamml 0.4.0 | **94.5%** (0.12%)<br>92.6 to 96.2 | **96.4%** (0.47%)<br>94.8 to 97.7 | **85.2%** (0.00%)<br>82.3 to 88.0 | 0.9990 | 0 |
| spamml 0.3.0 | **96.8%** (0.12%)<br>95.4 to 98.0 | **98.1%** (0.12%)<br>97.0 to 99.1 | **86.4%** (0.00%)<br>83.4 to 89.1 | 0.9995 | 0 |
| Mailflare rules | **1.9%** (0.12%)<br>0.7 to 3.2 | **8.3%** (0.12%)<br>6.2 to 10.5 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.4998 | 0 |
| Mailflare rules + spamml 0.4.0 | **91.6%** (0.00%)<br>89.3 to 93.6 | **96.5%** (0.71%)<br>95.0 to 97.8 | **85.2%** (0.00%)<br>82.3 to 88.0 | 0.9824 | 0 |
| SpamAssassin, as installed | **15.5%** (0.00%)<br>12.9 to 18.4 | **20.0%** (0.00%)<br>17.0 to 23.0 | **13.6%** (0.00%)<br>11.1 to 16.4 | 0.8318 | 0 |
| SpamAssassin + word learner | **87.8%** (0.00%)<br>85.2 to 90.2 | **89.8%** (0.00%)<br>87.4 to 92.2 | **40.2%** (0.00%)<br>36.3 to 44.0 | 0.9998 | 0 |
| Rspamd, as installed | **5.2%** (2.82%)<br>3.7 to 7.0 | **7.3%** (5.76%)<br>5.4 to 9.3 | **18.0%** (39.84%)<br>15.1 to 21.1 | 0.3524 | 0 |
| Rspamd, preparation rules off | **9.7%** (2.82%)<br>7.6 to 12.1 | **18.3%** (6.35%)<br>15.4 to 21.4 | **4.8%** (0.24%)<br>3.3 to 6.5 | 0.6782 | 0 |
| Rspamd + word learner | **63.6%** (1.29%)<br>59.7 to 67.3 | **70.2%** (3.29%)<br>66.7 to 73.9 | **74.5%** (4.58%)<br>71.2 to 77.9 | 0.9207 | 0 |
| Rspamd + word learner, preparation rules off | **83.2%** (1.18%)<br>80.1 to 86.0 | **87.7%** (3.41%)<br>85.1 to 90.1 | **42.8%** (0.00%)<br>39.1 to 46.6 | 0.9895 | 0 |
| Bogofilter | **95.2%** (0.00%)<br>93.7 to 96.9 | **96.5%** (0.00%)<br>95.1 to 97.9 | **86.8%** (0.00%)<br>84.3 to 89.4 | 0.9998 | 0 |
| RoBERTa spam | **28.3%** (0.00%)<br>24.7 to 32.1 | **43.8%** (0.12%)<br>39.8 to 47.8 | **81.3%** (1.41%)<br>78.3 to 84.2 | 0.9568 | 0 |
| BERT-tiny Enron | **15.4%** (0.00%)<br>12.4 to 18.5 | **21.6%** (0.47%)<br>18.3 to 25.3 | **88.0%** (57.70%)<br>85.2 to 90.4 | 0.8326 | 0 |

## Our own inboxes

679 good, 21 bad.

| filter | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|
| spamml 0.4.0 | **47.6%** (5.74%)<br>25.0 to 81.8 | **57.1%** (8.84%)<br>32.4 to 92.9 | **28.6%** (0.74%)<br>7.1 to 66.7 | 0.8102 | 0 |
| spamml 0.3.0 | **90.5%** (86.16%)<br>70.0 to 100.0 | **100.0%** (88.66%)<br>100.0 to 100.0 | **81.0%** (64.51%)<br>50.0 to 100.0 | 0.6113 | 0 |
| Mailflare rules | **9.5%** (7.95%)<br>0.0 to 26.1 | **9.5%** (23.56%)<br>0.0 to 26.1 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.4506 | 0 |
| Mailflare rules + spamml 0.4.0 | **33.3%** (4.71%)<br>12.5 to 69.2 | **66.7%** (18.70%)<br>47.4 to 90.9 | **28.6%** (0.74%)<br>7.1 to 66.7 | 0.7679 | 0 |
| SpamAssassin, as installed | **0.0%** (3.53%)<br>0.0 to 0.0 | **0.0%** (7.07%)<br>0.0 to 0.0 | **0.0%** (2.95%)<br>0.0 to 0.0 | 0.4315 | 0 |
| SpamAssassin + word learner | **23.8%** (11.78%)<br>0.0 to 52.6 | **47.6%** (17.08%)<br>21.6 to 78.3 | **0.0%** (5.45%)<br>0.0 to 0.0 | 0.7094 | 0 |
| Rspamd, as installed | **19.0%** (14.58%)<br>0.0 to 40.0 | **23.8%** (16.05%)<br>0.0 to 46.4 | **52.4%** (49.34%)<br>20.0 to 81.0 | 0.5207 | 0 |
| Rspamd, preparation rules off | **4.8%** (11.78%)<br>0.0 to 11.5 | **47.6%** (21.35%)<br>14.3 to 80.8 | **0.0%** (6.33%)<br>0.0 to 0.0 | 0.5207 | 0 |
| Rspamd + word learner | **57.1%** (27.98%)<br>23.5 to 87.5 | **81.0%** (47.13%)<br>54.5 to 96.3 | **81.0%** (48.16%)<br>54.5 to 96.3 | 0.7292 | 0 |
| Rspamd + word learner, preparation rules off | **57.1%** (29.01%)<br>23.5 to 87.5 | **81.0%** (47.13%)<br>54.5 to 96.3 | **38.1%** (13.25%)<br>8.3 to 66.7 | 0.7283 | 0 |
| Bogofilter | **71.4%** (27.10%)<br>36.3 to 90.9 | **71.4%** (35.05%)<br>36.3 to 90.9 | **52.4%** (10.01%)<br>8.3 to 76.0 | 0.7766 | 0 |
| RoBERTa spam | **47.6%** (8.10%)<br>7.7 to 71.4 | **52.4%** (13.99%)<br>7.7 to 78.8 | **81.0%** (47.72%)<br>53.3 to 100.0 | 0.7848 | 0 |
| BERT-tiny Enron | **9.5%** (3.24%)<br>0.0 to 21.1 | **14.3%** (6.33%)<br>0.0 to 29.7 | **85.7%** (76.88%)<br>62.5 to 100.0 | 0.5794 | 0 |

## Shop mail

Marketing mail: good mail only, so only false alarms are counted.

277 good, 0 bad.

| filter | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|
| spamml 0.4.0 | **-** (0.72%) | **-** (2.53%) | **-** (0.00%) | - | 0 |
| spamml 0.3.0 | **-** (68.95%) | **-** (80.87%) | **-** (13.72%) | - | 0 |
| Mailflare rules | **-** (1.08%) | **-** (11.19%) | **-** (0.00%) | - | 0 |
| Mailflare rules + spamml 0.4.0 | **-** (0.00%) | **-** (2.17%) | **-** (0.00%) | - | 0 |
| SpamAssassin, as installed | **-** (0.00%) | **-** (0.00%) | **-** (0.00%) | - | 0 |
| SpamAssassin + word learner | **-** (8.30%) | **-** (10.11%) | **-** (0.72%) | - | 0 |
| Rspamd, as installed | **-** (0.36%) | **-** (0.36%) | **-** (12.27%) | - | 0 |
| Rspamd, preparation rules off | **-** (0.36%) | **-** (0.72%) | **-** (0.00%) | - | 0 |
| Rspamd + word learner | **-** (1.44%) | **-** (3.61%) | **-** (12.27%) | - | 0 |
| Rspamd + word learner, preparation rules off | **-** (1.44%) | **-** (11.19%) | **-** (0.00%) | - | 0 |
| Bogofilter | **-** (36.10%) | **-** (48.74%) | **-** (9.03%) | - | 0 |
| RoBERTa spam | **-** (25.99%) | **-** (40.79%) | **-** (90.97%) | - | 0 |
| BERT-tiny Enron | **-** (13.00%) | **-** (22.38%) | **-** (95.67%) | - | 0 |

## PhishPLENS

A public phishing and spam set, used for testing only.

68 good, 191 bad.

| filter | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|
| spamml 0.4.0 | **68.6%** (16.18%)<br>61.6 to 75.0 | **77.0%** (22.06%)<br>70.6 to 82.6 | **52.4%** (1.47%)<br>44.8 to 59.5 | 0.8409 | 0 |
| spamml 0.3.0 | **90.6%** (64.71%)<br>86.3 to 94.4 | **95.8%** (70.59%)<br>92.9 to 98.4 | **77.0%** (39.71%)<br>71.0 to 83.2 | 0.7346 | 0 |
| Mailflare rules | **8.9%** (2.94%)<br>5.1 to 13.0 | **17.3%** (14.71%)<br>12.2 to 23.2 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.5269 | 0 |
| Mailflare rules + spamml 0.4.0 | **62.8%** (10.29%)<br>55.2 to 69.7 | **80.1%** (27.94%)<br>74.1 to 85.8 | **52.4%** (1.47%)<br>44.8 to 59.5 | 0.8347 | 0 |
| SpamAssassin, as installed | **10.5%** (1.47%)<br>6.2 to 15.3 | **15.7%** (1.47%)<br>10.5 to 21.0 | **8.9%** (1.47%)<br>4.9 to 13.4 | 0.6656 | 0 |
| SpamAssassin + word learner | **49.7%** (17.65%)<br>42.8 to 56.9 | **56.0%** (17.65%)<br>48.7 to 63.2 | **25.7%** (4.41%)<br>19.6 to 32.3 | 0.7455 | 0 |
| Rspamd, as installed | **9.9%** (8.82%)<br>5.9 to 14.0 | **11.0%** (8.82%)<br>6.9 to 15.5 | **36.6%** (26.47%)<br>30.2 to 43.0 | 0.5184 | 0 |
| Rspamd, preparation rules off | **5.8%** (7.35%)<br>2.7 to 9.3 | **15.2%** (16.18%)<br>10.5 to 20.3 | **3.7%** (2.94%)<br>1.5 to 6.4 | 0.5184 | 0 |
| Rspamd + word learner | **47.1%** (16.18%)<br>40.1 to 54.5 | **64.4%** (23.53%)<br>57.3 to 70.8 | **67.0%** (32.35%)<br>60.0 to 73.3 | 0.7300 | 0 |
| Rspamd + word learner, preparation rules off | **50.8%** (16.18%)<br>43.4 to 57.9 | **64.4%** (25.00%)<br>57.3 to 70.8 | **15.2%** (4.41%)<br>10.4 to 20.3 | 0.7290 | 0 |
| Bogofilter | **56.5%** (20.59%)<br>49.5 to 63.5 | **64.9%** (30.88%)<br>57.9 to 71.9 | **31.9%** (8.82%)<br>25.4 to 38.0 | 0.7113 | 0 |
| RoBERTa spam | **20.9%** (5.88%)<br>15.2 to 26.7 | **26.7%** (10.29%)<br>20.3 to 33.2 | **60.7%** (41.18%)<br>53.1 to 67.5 | 0.6640 | 0 |
| BERT-tiny Enron | **8.4%** (0.00%)<br>4.6 to 12.5 | **12.6%** (7.35%)<br>8.2 to 17.6 | **89.0%** (85.29%)<br>84.7 to 93.1 | 0.5740 | 0 |

## Phishing only (old public test)

17,170 good, 670 bad.

| filter | 0.1% target | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|---|
| DistilBERT phishing | **39.3%** (0.23%)<br>34.4 to 43.9 | **66.9%** (0.86%)<br>61.0 to 72.4 | **76.6%** (1.48%)<br>72.6 to 80.7 | **89.3%** (4.36%)<br>86.9 to 91.6 | 0.9789 | 0 |
| spamml 0.4.0 | **95.4%** (0.26%)<br>93.5 to 97.0 | **97.6%** (0.71%)<br>96.4 to 98.7 | **99.0%** (1.34%)<br>98.2 to 99.7 | **93.3%** (0.10%)<br>91.1 to 95.2 | 0.9992 | 0 |
| spamml 0.3.0 | **94.8%** (0.15%)<br>92.9 to 96.4 | **98.4%** (0.66%)<br>97.2 to 99.3 | **98.8%** (1.31%)<br>97.9 to 99.6 | **89.3%** (0.06%)<br>86.2 to 91.7 | 0.9992 | 0 |
| Mailflare rules | **9.0%** (0.05%)<br>6.5 to 11.6 | **10.6%** (0.10%)<br>7.9 to 13.4 | **12.1%** (0.58%)<br>9.4 to 14.9 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.5960 | 0 |
| Mailflare rules + spamml 0.4.0 | **93.7%** (0.10%)<br>91.6 to 95.6 | **96.4%** (0.33%)<br>94.9 to 97.8 | **98.1%** (1.15%)<br>97.0 to 99.1 | **93.3%** (0.10%)<br>91.1 to 95.2 | 0.9896 | 0 |
| SpamAssassin, as installed | **35.5%** (0.10%)<br>31.0 to 40.1 | **52.2%** (0.24%)<br>48.2 to 56.6 | **60.4%** (0.53%)<br>56.3 to 64.6 | **47.6%** (0.20%)<br>42.6 to 52.9 | 0.9016 | 0 |
| SpamAssassin + word learner | **74.9%** (0.15%)<br>71.1 to 78.6 | **88.5%** (0.45%)<br>86.1 to 91.1 | **92.4%** (0.73%)<br>90.2 to 94.5 | **73.9%** (0.12%)<br>70.0 to 77.5 | 0.9958 | 0 |
| Rspamd, as installed | **8.8%** (0.05%)<br>5.3 to 13.4 | **18.8%** (0.51%)<br>14.0 to 24.6 | **26.1%** (0.91%)<br>20.9 to 31.8 | **52.8%** (22.66%)<br>48.0 to 57.6 | 0.6049 | 0 |
| Rspamd, preparation rules off | **14.2%** (0.10%)<br>9.4 to 20.4 | **23.0%** (0.27%)<br>18.3 to 29.1 | **36.3%** (1.07%)<br>31.3 to 42.0 | **14.2%** (0.10%)<br>9.4 to 20.4 | 0.8179 | 0 |
| Rspamd + word learner | **62.5%** (0.08%)<br>58.0 to 67.5 | **72.8%** (0.61%)<br>68.8 to 76.9 | **78.7%** (1.14%)<br>74.9 to 82.1 | **83.6%** (4.24%)<br>80.3 to 86.8 | 0.9453 | 0 |
| Rspamd + word learner, preparation rules off | **83.4%** (0.13%)<br>80.1 to 86.5 | **90.1%** (0.43%)<br>87.5 to 92.3 | **91.9%** (0.98%)<br>89.8 to 94.0 | **58.4%** (0.03%)<br>53.7 to 63.0 | 0.9965 | 0 |
| Bogofilter | **71.9%** (0.13%)<br>66.3 to 77.1 | **93.1%** (0.62%)<br>91.0 to 95.1 | **95.7%** (1.15%)<br>93.9 to 97.2 | **79.3%** (0.34%)<br>74.6 to 83.5 | 0.9980 | 0 |
| RoBERTa spam | **28.8%** (0.06%)<br>24.1 to 33.3 | **51.6%** (0.49%)<br>46.7 to 56.7 | **60.4%** (1.22%)<br>56.1 to 64.7 | **84.5%** (7.12%)<br>81.5 to 87.2 | 0.9635 | 0 |
| BERT-tiny Enron | **17.6%** (0.20%)<br>14.2 to 21.2 | **25.4%** (0.54%)<br>21.5 to 29.6 | **34.2%** (1.01%)<br>29.4 to 39.3 | **93.0%** (32.87%)<br>90.8 to 95.0 | 0.9029 | 0 |

## Hand-written ordinary mail (lower is better)

59 invented but ordinary messages (receipts, sign-in codes, notices).

| filter | default cut-off | 0.5% target cut-off |
|---|---|---|
| spamml 0.4.0 | 0 of 59 | 8 of 59 |
| spamml 0.3.0 | 3 of 59 | 21 of 59 |
| Mailflare rules | 0 of 59 | 0 of 59 |
| Mailflare rules + spamml 0.4.0 | 0 of 59 | 4 of 59 |
| SpamAssassin, as installed | 0 of 59 | 0 of 59 |
| SpamAssassin + word learner | 2 of 59 | 9 of 59 |
| Rspamd, as installed | 3 of 59 | 0 of 59 |
| Rspamd, preparation rules off | 0 of 59 | 0 of 59 |
| Rspamd + word learner | 4 of 59 | 1 of 59 |
| Rspamd + word learner, preparation rules off | 0 of 59 | 2 of 59 |
| Bogofilter | 19 of 59 | 27 of 59 |
| RoBERTa spam | 31 of 59 | 11 of 59 |
| BERT-tiny Enron | 45 of 59 | 2 of 59 |
| DistilBERT phishing | 32 of 59 | 6 of 59 |

## Speed and memory

| filter | median ms | 90% under | 95% under | start-up ms | peak MB |
|---|---|---|---|---|---|
| spamml 0.3.0 | 0.242 | 0.936 | 1.745 | 40 | 194 |
| spamml 0.4.0 | 0.268 | 0.973 | 1.816 | 32 | 207 |
| Mailflare rules | 0.396 | 0.59 | 0.716 | - | 168 |
| Mailflare rules + spamml 0.4.0 | 0.713 | 1.571 | 2.562 | - | 212 |
| Bogofilter | 5.072 | 7.922 | 10.078 | - | 179 |
| RoBERTa spam | 70.879 | 132.18 | 133.245 | 6830 | 1103 |
| BERT-tiny Enron | 1.53 | 3.382 | 3.826 | 3205 | 450 |
| DistilBERT phishing | 34.899 | 68.082 | 68.658 | 3160 | 677 |
| SpamAssassin, as installed | 32.434 | 80.889 | 113.966 | 797 | 261 |
| SpamAssassin + word learner | 35.652 | 87.358 | 122.53 | 729 | 267 |
| Rspamd, as installed | 1.213 | 2.488 | 3.727 | 1132 | 228 |
| Rspamd + word learner | 1.648 | 4.111 | 5.168 | 1101 | 592 |

## Speed and memory: how

One filter at a time on an Apple M1 laptop with 8 GB, the same 1,000 old-test messages, after warm-up (SpamAssassin and Rspamd: once the daemon answered). Other programs were running (load about 2 to 4), so treat times as rough. Node 24.5; Bogofilter as a new process per message; AI models on the processor with 4 threads (Python 3.12, PyTorch 2.16); SpamAssassin and Rspamd in daemon mode inside a Linux virtual machine (Docker). Accuracy runs for the AI models used the laptop's graphics chip.

## Not covered

- Gmail and Outlook: their filters cannot be run on a test set.
- Live checks (blocklists, SPF, DKIM, contacts, a user's own training over time).
- Tuning of any rival beyond its word learner and cut-off.

## How to repeat

The benchmark code and saved scores are kept with the training project and are not part of this repository. The test mail cannot be redistributed.
