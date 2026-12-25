# Benchmarks

spamml 0.1.0 against other spam filters on the same emails. Summary and limits: the README.

**Read this first.** These tests favour spamml and Bogofilter:

- spamml's training mail came from the same sources as the test mail. So did the word learners added to Bogofilter, SpamAssassin and Rspamd.
- The same test sets were already used to report spamml's own results. They are not fresh.
- A fresh set (mail newer than the model, or from sources never opened in training) is planned but does not exist yet.
- The free AI models may have trained on some of the public sets used here. We did not check which.
- Old archived mail cannot be checked for SPF, DKIM or blocklists. Rspamd, SpamAssassin and Mailflare are likely to do better on live mail than here.

## Entrants

| Entry | Version | Setup |
|---|---|---|
| spamml | 0.1.0, `dist/spam-model.js` SHA-256 `bc8c07af0b3864f127d8f18d6e16eb1afe5c6866e0b6b90a51c16e1cf22a6dac` | the published build |
| spamml, earlier model | SHA-256 `5307f805b359a59c74b71b407375533a40c8e243d4cfe5883ca308e8dd7aa7ad`, not shipped | trained on nothing from 2025 on; used only for the time test |
| Mailflare rules | source at commit `f30b5455` plus work not yet committed; rule files SHA-256 `bef21d1c0ecdb6cceddbf8e16b8e3fd4ff04cf635d8772d20e6ae94a10cff188` | empty account: no contacts, reputation, learning or blocklists |
| Mailflare rules + spamml | same, with the `email-spamml` plugin in "score" mode | adds +40, +25 or -8 points |
| SpamAssassin | 4.0.1 (Debian package 4.0.1-5), rules update 1942549 | Docker image from `debian:trixie-slim` (`sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979`); local tests only (`-L`); auto-learning off |
| Rspamd | 4.3.4 (reports `4.3.4-dev`, git 861c9d40d), Redis 8.0.2 | official image `rspamd/rspamd@sha256:c153d32e63c872db3541c666edc5768b95c3b9a0585264126fd45e9bf8915cf8`; its own lists fetched when the image was built; network modules off (blocklists, fuzzy check, SPF, DKIM, DMARC, ARC and others) |
| Bogofilter | 1.2.5 (Homebrew, SQLite) | default settings, trained by us |
| RoBERTa spam | `mshenoda/roberta-spam` at `d0544d2a`, MIT, weights SHA-256 `fc4dbd430cc98939502e52d1c197928d6fda34e52dddfd6f60d957e2259f4e8a` | as published |
| BERT-tiny Enron | `mrm8488/bert-tiny-finetuned-enron-spam-detection` at `2f5580bf`, Apache 2.0, weights SHA-256 `5bb627b957b5b18231130f3c17d8ec5d25298de59116c7a6d6fa3fb675522f53` | as published |
| DistilBERT phishing | `cybersectony/phishing-email-detection-distilbert_v2.4.1` at `6724dec1`, Apache 2.0, weights SHA-256 `42e571f4e66cc6e34f949ebbcc61d7d2299fbfda29d2ebbbcfe11225133e6e71` | as published; phishing outputs 1 and 3 counted |

Word learners were taught exactly the training messages of the spamml model they are compared with: 289,591 (96,809 unwanted) for the shipped model, 267,385 (87,024 unwanted) for the earlier one. No test or validation mail.

## What each filter was given

- spamml and the AI models: subject, text, HTML, From, Reply-To and attachment names (the AI models: subject and visible text).
- Rspamd, SpamAssassin, Bogofilter and Mailflare rules: raw messages. Of 54,859 messages, 16,383 are originals with their `Received` headers, 6,681 are list-archive originals without them, and 31,795 were rebuilt. Originals were used with archive, list and earlier-filter headers removed (`X-Spam-*`, `List-*`, `Delivered-To`, `Return-Path`, `Sender`, `Precedence` and the like). `Received` was kept. Missing `Date`, `To` or `Message-ID` were added.
- Where a public set has only sender, subject and body, a minimal message was built with a fixed `Date`, `To` and `Message-ID`, to reduce header rules that punish it for being rebuilt. Some still fire (see the Rspamd section). Results by form are reported separately.
- The word learners were taught from rebuilt messages for every training row, so that archive headers could not give the answer away.
- Rspamd's learner decides for itself what to store: it skips mail it is already sure about. Training mail was fed spam and good mixed, in proportion. It stored 27,066 unwanted and 28,664 good messages for the shipped-model set, and 26,579 and 27,809 for the earlier one. None were refused. SpamAssassin stored 96,800 and 192,782, and 87,017 and 180,361.
- Attachments are empty parts with only their name and type.
- Mailing-list footers and subject tags stay in the text. spamml strips them itself; this may help the other learners on list mail.

The AI models read at most 512 tokens. Cut short: RoBERTa 17,050, BERT-tiny 15,856, DistilBERT 15,856 of 54,859 messages.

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
| Grouped test | 16,845 | 14,263 | public mail up to 2024, held out by groups of near-copies |
| Newest three months | 708 | 598 | held out of the shipped model; good mail is all mailing lists, unwanted is almost all one spam archive |
| Time test | 3,734 | 8,559 | 2025 and later; only for the earlier model, because the shipped one trained on most of it |

The counts are the 80% used for measuring. The other 20% (near-copies kept together) was used only to choose cut-offs: 4,094, 355 and 925 good messages.

**Leak check.** No scored message shares a row or a near-copy group with the training mail it is judged against. A second check from the text itself found a few look-alikes, which were left out of every table: 86 from the grouped test (17 with the same words, the rest loosely similar), 2 from the newest months, 1 from the time test.

Before any of that, spamml's scores here were checked against its report on the full grouped test: 87.19% caught at 0.1% flagged, and 80.57% caught with 0.062% flagged at the shipped cut-off.

## How to read the tables

- Each cell: **unwanted mail caught** (good mail wrongly flagged on the test part), then the 95% range of the caught figure, from resampling groups of near-copies.
- "0.1% target": the cut-off that flags at most that share of good mail on the 20% part. The share it then flags on the test part is the figure in brackets; it can differ.
- A message is flagged only above the cut-off, and equal scores are never split. Filters with many equal scores (Bogofilter, Mailflare rules) can flag far less than the target.
- Default cut-offs: spamml 0.992, Mailflare 55 ("strict", the default), SpamAssassin 5.0, Rspamd 6 ("add header"), Bogofilter 0.99, AI models their most likely label.
- The 0.1% column is left out where there are fewer than 5,000 good messages.
- AUC: 1.0 is perfect ranking. "Failed" messages count as not flagged.

## Grouped test

| filter | 0.1% target | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|---|
| spamml 0.1.0 | **90.6%** (0.15%)<br>89.9 to 91.3 | **96.5%** (0.53%)<br>96.1 to 96.9 | **98.0%** (1.05%)<br>97.7 to 98.2 | **80.8%** (0.06%)<br>79.6 to 81.9 | 0.9987<br>0.9984 to 0.9989 | 0 |
| Mailflare rules | **0.8%** (0.05%)<br>0.6 to 1.0 | **1.2%** (0.11%)<br>1.0 to 1.4 | **2.1%** (0.48%)<br>1.7 to 2.4 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.5033<br>0.4994 to 0.5070 | 0 |
| Mailflare rules + spamml | **81.5%** (0.09%)<br>80.4 to 82.6 | **81.5%** (0.09%)<br>80.4 to 82.6 | **97.8%** (1.03%)<br>97.6 to 98.1 | **0.8%** (0.00%)<br>0.6 to 0.9 | 0.9883<br>0.9868 to 0.9898 | 0 |
| SpamAssassin, as installed | **7.8%** (0.06%)<br>7.1 to 8.5 | **16.7%** (0.28%)<br>15.5 to 18.1 | **23.8%** (0.61%)<br>22.2 to 25.6 | **12.3%** (0.18%)<br>11.4 to 13.4 | 0.6847<br>0.6717 to 0.6985 | 0 |
| SpamAssassin + word learner | **44.8%** (0.11%)<br>42.8 to 46.8 | **85.4%** (0.49%)<br>84.7 to 86.2 | **92.4%** (1.01%)<br>91.8 to 92.9 | **37.3%** (0.08%)<br>35.2 to 39.4 | 0.9949<br>0.9942 to 0.9959 | 0 |
| Rspamd, as installed | **3.4%** (0.05%)<br>3.0 to 3.8 | **7.6%** (0.54%)<br>6.9 to 8.4 | **10.0%** (0.99%)<br>9.1 to 11.0 | **31.6%** (23.63%)<br>29.8 to 33.3 | 0.5003<br>0.4866 to 0.5148 | 0 |
| Rspamd, preparation rules off | **7.2%** (0.11%)<br>6.5 to 7.9 | **11.3%** (0.27%)<br>10.3 to 12.4 | **15.3%** (0.97%)<br>14.0 to 16.7 | **6.8%** (0.11%)<br>6.2 to 7.5 | 0.5285<br>0.5107 to 0.5442 | 0 |
| Rspamd + word learner | **43.0%** (0.12%)<br>41.1 to 45.0 | **69.5%** (0.54%)<br>67.9 to 71.1 | **73.3%** (1.09%)<br>71.8 to 74.8 | **81.9%** (5.28%)<br>80.8 to 83.1 | 0.9654<br>0.9628 to 0.9679 | 0 |
| Rspamd + word learner, preparation rules off | **60.3%** (0.14%)<br>58.9 to 61.8 | **73.5%** (0.43%)<br>72.0 to 74.9 | **79.0%** (0.90%)<br>77.7 to 80.2 | **22.0%** (0.04%)<br>20.4 to 23.7 | 0.9856<br>0.9843 to 0.9869 | 0 |
| Bogofilter | **76.9%** (0.14%)<br>75.8 to 78.2 | **91.7%** (0.49%)<br>91.0 to 92.3 | **94.6%** (0.99%)<br>94.1 to 95.1 | **79.8%** (0.30%)<br>78.8 to 81.0 | 0.9976<br>0.9971 to 0.9979 | 0 |
| RoBERTa spam | **38.9%** (0.07%)<br>36.3 to 41.8 | **63.7%** (0.46%)<br>61.6 to 65.7 | **73.8%** (1.06%)<br>72.2 to 75.2 | **90.5%** (7.42%)<br>89.7 to 91.3 | 0.9750<br>0.9717 to 0.9781 | 0 |
| BERT-tiny Enron | **22.0%** (0.21%)<br>20.2 to 23.9 | **32.3%** (0.55%)<br>30.0 to 34.7 | **41.2%** (0.91%)<br>38.9 to 43.8 | **95.6%** (32.97%)<br>95.1 to 96.0 | 0.9329<br>0.9278 to 0.9372 | 0 |

## Newest three months

Small: a few hundred good messages decide the cut-offs, so the targets are rough.

| filter | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|
| spamml 0.1.0 | **93.8%** (0.14%)<br>91.8 to 95.8 | **96.0%** (0.71%)<br>94.2 to 97.6 | **85.6%** (0.00%)<br>82.5 to 88.6 | 0.9987<br>0.9979 to 0.9993 | 0 |
| Mailflare rules | **8.2%** (0.28%)<br>5.8 to 10.6 | **8.2%** (0.28%)<br>5.8 to 10.6 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.4999<br>0.4741 to 0.5242 | 0 |
| Mailflare rules + spamml | **89.8%** (0.00%)<br>87.0 to 92.3 | **89.8%** (0.00%)<br>87.0 to 92.3 | **1.0%** (0.00%)<br>0.2 to 2.3 | 0.9907<br>0.9841 to 0.9965 | 0 |
| SpamAssassin, as installed | **39.5%** (0.85%)<br>35.0 to 43.9 | **39.5%** (0.85%)<br>35.0 to 43.9 | **11.0%** (0.00%)<br>8.5 to 13.8 | 0.8374<br>0.8134 to 0.8617 | 0 |
| SpamAssassin + word learner | **90.8%** (0.14%)<br>88.4 to 93.1 | **93.8%** (0.71%)<br>91.8 to 95.7 | **37.1%** (0.00%)<br>32.6 to 41.4 | 0.9987<br>0.9979 to 0.9994 | 0 |
| Rspamd, as installed | **2.3%** (1.13%)<br>1.2 to 3.6 | **2.3%** (1.13%)<br>1.2 to 3.6 | **19.1%** (59.75%)<br>15.9 to 22.6 | 0.2588<br>0.2240 to 0.2925 | 0 |
| Rspamd, preparation rules off | **3.2%** (0.71%)<br>1.8 to 4.7 | **3.2%** (0.71%)<br>1.8 to 4.7 | **4.8%** (8.62%)<br>3.2 to 6.7 | 0.5617<br>0.5207 to 0.6010 | 0 |
| Rspamd + word learner | **35.6%** (3.67%)<br>31.3 to 40.0 | **39.5%** (4.38%)<br>35.2 to 43.9 | **55.7%** (18.22%)<br>51.3 to 60.3 | 0.7736<br>0.7447 to 0.8053 | 0 |
| Rspamd + word learner, preparation rules off | **46.3%** (3.11%)<br>41.7 to 50.9 | **47.3%** (4.38%)<br>42.8 to 51.9 | **23.2%** (1.13%)<br>19.7 to 27.0 | 0.9048<br>0.8847 to 0.9231 | 0 |
| Bogofilter | **76.3%** (0.14%)<br>72.8 to 79.5 | **80.8%** (0.28%)<br>77.6 to 83.8 | **82.9%** (0.85%)<br>79.8 to 85.8 | 0.9974<br>0.9954 to 0.9986 | 0 |
| RoBERTa spam | **16.1%** (0.00%)<br>13.1 to 19.1 | **19.6%** (0.14%)<br>16.2 to 23.0 | **81.8%** (14.69%)<br>78.6 to 84.7 | 0.9066<br>0.8899 to 0.9222 | 0 |
| BERT-tiny Enron | **21.6%** (0.56%)<br>18.3 to 25.5 | **30.6%** (2.54%)<br>26.8 to 35.0 | **88.6%** (59.18%)<br>85.9 to 91.3 | 0.7788<br>0.7518 to 0.8133 | 0 |

## Time test, earlier model (not shipped)

| filter | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|
| spamml, earlier model | **83.0%** (0.35%)<br>82.0 to 83.9 | **84.8%** (0.43%)<br>84.0 to 85.6 | **56.3%** (0.00%)<br>55.1 to 57.5 | 0.9978<br>0.9972 to 0.9983 | 0 |
| Mailflare rules | **3.8%** (0.19%)<br>3.3 to 4.3 | **3.8%** (0.19%)<br>3.3 to 4.3 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.2591<br>0.2471 to 0.2719 | 0 |
| Mailflare rules + spamml, earlier model | **59.1%** (0.00%)<br>57.8 to 60.5 | **59.1%** (0.00%)<br>57.8 to 60.5 | **2.7%** (0.00%)<br>2.3 to 3.1 | 0.9281<br>0.9241 to 0.9317 | 0 |
| SpamAssassin, as installed | **34.0%** (0.75%)<br>32.6 to 35.6 | **36.0%** (1.23%)<br>34.6 to 37.6 | **13.4%** (0.00%)<br>12.1 to 15.0 | 0.7905<br>0.7837 to 0.7970 | 0 |
| SpamAssassin + word learner | **88.6%** (0.16%)<br>87.6 to 89.4 | **99.4%** (0.91%)<br>99.3 to 99.6 | **30.2%** (0.00%)<br>28.8 to 31.7 | 0.9990<br>0.9986 to 0.9994 | 0 |
| Rspamd, as installed | **14.6%** (0.46%)<br>13.7 to 15.4 | **15.2%** (0.62%)<br>14.3 to 16.0 | **60.6%** (38.08%)<br>59.3 to 62.1 | 0.6200<br>0.6016 to 0.6415 | 0 |
| Rspamd, preparation rules off | **45.7%** (0.48%)<br>44.4 to 47.0 | **52.8%** (1.02%)<br>51.5 to 54.3 | **41.7%** (0.35%)<br>40.4 to 43.0 | 0.8459<br>0.8336 to 0.8578 | 0 |
| Rspamd + word learner | **38.3%** (0.32%)<br>36.9 to 39.6 | **51.5%** (1.66%)<br>50.1 to 52.8 | **70.9%** (10.34%)<br>69.5 to 72.2 | 0.8575<br>0.8486 to 0.8683 | 0 |
| Rspamd + word learner, preparation rules off | **72.3%** (0.70%)<br>71.0 to 73.6 | **76.2%** (1.29%)<br>74.9 to 77.5 | **50.7%** (0.05%)<br>49.4 to 52.2 | 0.9702<br>0.9666 to 0.9732 | 0 |
| Bogofilter | **93.3%** (0.21%)<br>92.7 to 93.8 | **98.7%** (0.51%)<br>98.5 to 99.0 | **71.4%** (0.16%)<br>70.2 to 72.5 | 0.9988<br>0.9981 to 0.9993 | 0 |
| RoBERTa spam | **11.7%** (0.13%)<br>10.7 to 12.8 | **16.6%** (0.48%)<br>15.4 to 17.9 | **47.2%** (4.26%)<br>45.6 to 48.8 | 0.7976<br>0.7859 to 0.8078 | 0 |
| BERT-tiny Enron | **7.2%** (0.35%)<br>6.6 to 7.9 | **8.2%** (0.64%)<br>7.5 to 8.9 | **56.6%** (56.27%)<br>55.1 to 58.0 | 0.5332<br>0.5162 to 0.5463 | 0 |

## Phishing only (grouped test)

The phishing messages against all good mail. Ordinary spam is left out. Cut-offs are the same as above.

| filter | 0.1% target | 0.5% target | 1% target | default cut-off | AUC | failed |
|---|---|---|---|---|---|---|
| DistilBERT phishing | **37.2%** (0.24%)<br>32.6 to 41.6 | **65.1%** (0.88%)<br>59.5 to 70.3 | **72.5%** (1.40%)<br>68.1 to 76.7 | **88.7%** (4.65%)<br>86.3 to 91.0 | 0.9782<br>0.9733 to 0.9823 | 0 |
| spamml 0.1.0 | **94.1%** (0.15%)<br>92.2 to 95.8 | **97.9%** (0.53%)<br>96.8 to 98.9 | **98.3%** (1.05%)<br>97.3 to 99.2 | **88.5%** (0.06%)<br>85.7 to 91.2 | 0.9992<br>0.9985 to 0.9996 | 0 |
| Mailflare rules | **9.7%** (0.05%)<br>7.2 to 12.3 | **11.4%** (0.11%)<br>8.8 to 14.3 | **13.1%** (0.48%)<br>10.4 to 16.1 | **0.0%** (0.00%)<br>0.0 to 0.0 | 0.5970<br>0.5682 to 0.6239 | 0 |
| Mailflare rules + spamml | **89.7%** (0.09%)<br>87.0 to 92.2 | **89.7%** (0.09%)<br>87.0 to 92.2 | **98.3%** (1.03%)<br>97.3 to 99.2 | **9.4%** (0.00%)<br>7.0 to 12.1 | 0.9929<br>0.9891 to 0.9963 | 0 |
| SpamAssassin, as installed | **32.4%** (0.06%)<br>28.0 to 36.8 | **55.6%** (0.28%)<br>51.7 to 59.5 | **65.1%** (0.61%)<br>61.1 to 68.7 | **45.4%** (0.18%)<br>40.7 to 50.0 | 0.8955<br>0.8784 to 0.9110 | 0 |
| SpamAssassin + word learner | **75.5%** (0.11%)<br>71.8 to 78.6 | **89.0%** (0.49%)<br>86.4 to 91.5 | **95.2%** (1.01%)<br>93.4 to 97.0 | **72.0%** (0.08%)<br>68.2 to 75.6 | 0.9966<br>0.9938 to 0.9982 | 0 |
| Rspamd, as installed | **8.6%** (0.05%)<br>5.1 to 13.1 | **18.5%** (0.54%)<br>13.6 to 24.3 | **25.6%** (0.99%)<br>20.7 to 31.8 | **52.0%** (23.63%)<br>47.3 to 57.0 | 0.5971<br>0.5532 to 0.6330 | 0 |
| Rspamd, preparation rules off | **14.6%** (0.11%)<br>9.9 to 20.8 | **23.2%** (0.27%)<br>18.4 to 29.0 | **35.4%** (0.97%)<br>30.3 to 40.8 | **14.6%** (0.11%)<br>9.9 to 20.8 | 0.8106<br>0.7886 to 0.8322 | 0 |
| Rspamd + word learner | **58.0%** (0.12%)<br>53.3 to 62.7 | **70.3%** (0.54%)<br>66.2 to 74.2 | **73.9%** (1.09%)<br>69.8 to 77.7 | **79.9%** (5.28%)<br>76.3 to 83.2 | 0.9248<br>0.9087 to 0.9394 | 0 |
| Rspamd + word learner, preparation rules off | **78.0%** (0.14%)<br>74.4 to 81.4 | **86.1%** (0.43%)<br>82.8 to 88.9 | **90.0%** (0.90%)<br>87.3 to 92.5 | **59.6%** (0.04%)<br>55.2 to 64.1 | 0.9942<br>0.9924 to 0.9956 | 0 |
| Bogofilter | **74.8%** (0.14%)<br>71.1 to 78.4 | **92.0%** (0.49%)<br>89.7 to 94.1 | **94.6%** (0.99%)<br>92.7 to 96.3 | **78.9%** (0.30%)<br>75.5 to 82.0 | 0.9980<br>0.9974 to 0.9985 | 0 |
| RoBERTa spam | **28.0%** (0.07%)<br>23.8 to 32.1 | **49.0%** (0.46%)<br>44.0 to 53.6 | **57.6%** (1.06%)<br>53.5 to 61.8 | **84.5%** (7.42%)<br>81.5 to 87.2 | 0.9615<br>0.9536 to 0.9680 | 0 |
| BERT-tiny Enron | **16.6%** (0.21%)<br>13.6 to 19.7 | **23.9%** (0.55%)<br>20.4 to 27.7 | **32.0%** (0.91%)<br>27.6 to 36.0 | **93.2%** (32.97%)<br>91.2 to 95.1 | 0.9016<br>0.8892 to 0.9115 | 0 |

## Raw originals against rebuilt messages (grouped test)

The AI models and spamml get the same input either way; the difference for them is only which sources fall in each column.

**Default cut-off**: caught (good wrongly flagged)

| filter | raw, with Received (2,638 unwanted, 1,560 good) | raw, archive export (886 unwanted, 709 good) | rebuilt (10,739 unwanted, 14,576 good) |
|---|---|---|---|
| spamml 0.1.0 | 90.8% (0.00%) | 94.4% (0.00%) | 77.2% (0.07%) |
| Mailflare rules | 0.0% (0.00%) | 0.0% (0.00%) | 0.0% (0.00%) |
| Mailflare rules + spamml | 3.1% (0.00%) | 0.9% (0.00%) | 0.2% (0.00%) |
| SpamAssassin, as installed | 34.2% (0.96%) | 12.5% (0.00%) | 6.9% (0.11%) |
| SpamAssassin + word learner | 72.5% (0.26%) | 50.6% (0.00%) | 27.6% (0.06%) |
| Rspamd, as installed | 47.1% (23.21%) | 58.0% (5.92%) | 25.6% (24.53%) |
| Rspamd + word learner | 76.5% (4.94%) | 86.0% (0.56%) | 82.9% (5.54%) |
| Bogofilter | 83.1% (0.19%) | 83.6% (0.00%) | 78.7% (0.32%) |
| RoBERTa spam | 85.9% (6.47%) | 90.5% (0.85%) | 91.7% (7.84%) |
| BERT-tiny Enron | 92.3% (54.55%) | 93.8% (37.94%) | 96.6% (30.42%) |

**0.5% target cut-off**: caught (good wrongly flagged)

| filter | raw, with Received (2,638 unwanted, 1,560 good) | raw, archive export (886 unwanted, 709 good) | rebuilt (10,739 unwanted, 14,576 good) |
|---|---|---|---|
| spamml 0.1.0 | 97.8% (0.51%) | 98.9% (0.00%) | 96.0% (0.56%) |
| Mailflare rules | 4.5% (0.51%) | 1.2% (0.00%) | 0.3% (0.08%) |
| Mailflare rules + spamml | 92.5% (0.13%) | 94.8% (0.00%) | 77.7% (0.09%) |
| SpamAssassin, as installed | 45.3% (1.22%) | 18.8% (0.00%) | 9.5% (0.20%) |
| SpamAssassin + word learner | 92.3% (1.22%) | 93.5% (0.00%) | 83.1% (0.43%) |
| Rspamd, as installed | 21.8% (4.17%) | 43.2% (0.00%) | 1.2% (0.18%) |
| Rspamd + word learner | 59.7% (0.96%) | 76.6% (0.14%) | 71.3% (0.51%) |
| Bogofilter | 92.7% (0.19%) | 94.5% (0.00%) | 91.2% (0.54%) |
| RoBERTa spam | 43.6% (0.64%) | 36.5% (0.14%) | 70.8% (0.45%) |
| BERT-tiny Enron | 14.7% (0.71%) | 24.5% (0.42%) | 37.2% (0.54%) |

## Mailflare's own spam cut-offs

| set | filter | 55 (strict, the default) | 70 (normal) | 85 (relaxed) |
|---|---|---|---|---|
| grouped | Mailflare rules | **0.0%** (0.00%) | **0.0%** (0.00%) | **0.0%** (0.00%) |
| grouped | Mailflare rules + spamml | **0.8%** (0.00%) | **0.0%** (0.00%) | **0.0%** (0.00%) |
| newest | Mailflare rules | **0.0%** (0.00%) | **0.0%** (0.00%) | **0.0%** (0.00%) |
| newest | Mailflare rules + spamml | **1.0%** (0.00%) | **0.0%** (0.00%) | **0.0%** (0.00%) |
| time (model A) | Mailflare rules | **0.0%** (0.00%) | **0.0%** (0.00%) | **0.0%** (0.00%) |
| time (model A) | Mailflare rules + spamml | **2.7%** (0.00%) | **0.1%** (0.00%) | **0.0%** (0.00%) |

## Rspamd's two levels

| set | filter | add header, 6 (default) | reject, 15 |
|---|---|---|---|
| grouped | Rspamd, as installed | **31.6%** (23.63%) | **0.5%** (0.00%) |
| grouped | Rspamd + word learner | **81.9%** (5.28%) | **2.3%** (0.00%) |
| newest | Rspamd, as installed | **19.1%** (59.75%) | **0.2%** (0.00%) |
| newest | Rspamd + word learner | **55.7%** (18.22%) | **1.2%** (0.14%) |
| time (model A) | Rspamd, as installed | **60.6%** (38.08%) | **0.6%** (0.00%) |
| time (model A) | Rspamd + word learner | **70.9%** (10.34%) | **2.7%** (0.00%) |

## By source (grouped test, 0.5% target)

**Unwanted mail caught**

| source | messages | spamml 0.1.0 | Mailflare rules | Mailflare rules + spamml | SpamAssassin, as installed | SpamAssassin + word learner | Rspamd, as installed | Rspamd + word learner | Bogofilter | RoBERTa spam | BERT-tiny Enron |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ceas08 | 2122 | 98.4% | 0.0% | 86.9% | 1.5% | 87.0% | 0.0% | 73.2% | 97.9% | 86.9% | 33.7% |
| enron | 1654 | 96.3% | 0.1% | 83.1% | 13.2% | 83.4% | 0.2% | 78.7% | 89.2% | 94.2% | 50.4% |
| ling | 67 | 91.0% | 0.0% | 68.7% | 6.0% | 53.7% | 0.0% | 74.6% | 71.6% | 67.2% | 19.4% |
| nazario | 368 | 97.8% | 18.2% | 94.6% | 37.0% | 84.5% | 20.1% | 50.3% | 93.5% | 14.9% | 0.8% |
| nazario_csv | 32 | 93.8% | 21.9% | 50.0% | 3.1% | 50.0% | 6.2% | 46.9% | 59.4% | 25.0% | 0.0% |
| nigerian | 310 | 98.4% | 2.3% | 88.1% | 83.2% | 98.4% | 17.7% | 96.5% | 93.5% | 91.9% | 53.9% |
| spamassassin | 194 | 93.8% | 3.1% | 78.4% | 69.1% | 94.3% | 31.4% | 70.1% | 83.0% | 79.4% | 29.9% |
| spamassassin_csv | 83 | 88.0% | 0.0% | 55.4% | 3.6% | 67.5% | 2.4% | 75.9% | 79.5% | 74.7% | 8.4% |
| trec05 | 2889 | 94.6% | 0.6% | 74.0% | 13.3% | 83.6% | 1.6% | 68.2% | 91.9% | 59.3% | 34.7% |
| trec06 | 389 | 94.3% | 0.3% | 66.6% | 6.7% | 73.3% | 3.3% | 56.0% | 87.9% | 48.6% | 22.9% |
| trec07 | 3193 | 95.8% | 0.1% | 73.4% | 3.0% | 80.9% | 0.3% | 68.4% | 88.5% | 59.6% | 36.7% |
| untroubled | 2962 | 98.3% | 1.9% | 93.9% | 36.8% | 93.5% | 27.8% | 65.2% | 93.8% | 42.7% | 18.3% |

**Good mail wrongly flagged**

| source | messages | spamml 0.1.0 | Mailflare rules | Mailflare rules + spamml | SpamAssassin, as installed | SpamAssassin + word learner | Rspamd, as installed | Rspamd + word learner | Bogofilter | RoBERTa spam | BERT-tiny Enron |
|---|---|---|---|---|---|---|---|---|---|---|---|
| apache | 451 | 0.00% | 1.33% | 0.00% | 0.00% | 0.00% | 12.86% | 2.00% | 0.00% | 0.22% | 0.67% |
| ceas08 | 2499 | 0.40% | 0.20% | 0.04% | 0.32% | 1.00% | 0.44% | 0.44% | 0.16% | 1.16% | 0.72% |
| enron | 1897 | 0.84% | 0.00% | 0.05% | 0.26% | 0.58% | 0.11% | 1.21% | 2.48% | 0.00% | 0.11% |
| gnu | 510 | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 0.59% | 0.00% | 0.00% | 0.00% | 0.00% |
| ling | 373 | 0.80% | 0.27% | 0.27% | 0.00% | 0.54% | 0.00% | 4.29% | 0.54% | 2.14% | 0.00% |
| python | 690 | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 0.14% | 0.00% | 0.14% | 0.43% |
| spamassassin | 618 | 1.29% | 0.32% | 0.32% | 3.07% | 3.07% | 0.65% | 0.97% | 0.49% | 1.46% | 1.29% |
| spamassassin_csv | 155 | 0.00% | 0.65% | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 1.29% |
| trec05 | 4140 | 0.68% | 0.05% | 0.10% | 0.31% | 0.34% | 0.10% | 0.12% | 0.19% | 0.24% | 0.00% |
| trec06 | 1977 | 0.35% | 0.00% | 0.10% | 0.00% | 0.15% | 0.00% | 0.56% | 0.56% | 0.35% | 0.20% |
| trec07 | 3535 | 0.51% | 0.06% | 0.11% | 0.08% | 0.23% | 0.25% | 0.25% | 0.20% | 0.34% | 1.50% |

## By language (grouped test, 0.5% target)

Language is guessed from the text. Unwanted mail in other languages is rare here.

**Unwanted mail caught**

| lang | messages | spamml 0.1.0 | Mailflare rules | Mailflare rules + spamml | SpamAssassin, as installed | SpamAssassin + word learner | Rspamd, as installed | Rspamd + word learner | Bogofilter | RoBERTa spam | BERT-tiny Enron |
|---|---|---|---|---|---|---|---|---|---|---|---|
| de | 46 | 87.0% | 4.3% | 67.4% | 30.4% | 65.2% | 21.7% | 45.7% | 43.5% | 47.8% | 0.0% |
| en | 11309 | 96.7% | 1.1% | 82.1% | 18.7% | 86.6% | 8.5% | 72.2% | 92.7% | 65.6% | 35.5% |
| es | 70 | 88.6% | 4.3% | 71.4% | 10.0% | 50.0% | 7.1% | 50.0% | 48.6% | 70.0% | 1.4% |
| fr | 38 | 92.1% | 2.6% | 73.7% | 23.7% | 73.7% | 2.6% | 71.1% | 68.4% | 81.6% | 0.0% |
| ja | 42 | 97.6% | 19.0% | 90.5% | 35.7% | 100.0% | 14.3% | 90.5% | 97.6% | 2.4% | 0.0% |
| other | 2458 | 96.3% | 0.9% | 80.3% | 5.7% | 81.1% | 2.6% | 57.8% | 89.9% | 59.6% | 23.6% |
| pt | 108 | 95.4% | 2.8% | 75.9% | 7.4% | 78.7% | 5.6% | 64.8% | 80.6% | 66.7% | 6.5% |
| ru | 36 | 91.7% | 2.8% | 63.9% | 11.1% | 91.7% | 5.6% | 50.0% | 91.7% | 0.0% | 0.0% |
| zh | 116 | 97.4% | 3.4% | 69.0% | 31.0% | 94.0% | 24.1% | 69.0% | 97.4% | 2.6% | 0.0% |

**Good mail wrongly flagged**

| lang | messages | spamml 0.1.0 | Mailflare rules | Mailflare rules + spamml | SpamAssassin, as installed | SpamAssassin + word learner | Rspamd, as installed | Rspamd + word learner | Bogofilter | RoBERTa spam | BERT-tiny Enron |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | 15027 | 0.53% | 0.11% | 0.09% | 0.29% | 0.49% | 0.50% | 0.49% | 0.48% | 0.33% | 0.58% |
| other | 1701 | 0.53% | 0.12% | 0.06% | 0.29% | 0.47% | 0.88% | 0.94% | 0.59% | 1.06% | 0.29% |
| pt | 68 | 0.00% | 0.00% | 0.00% | 0.00% | 1.47% | 0.00% | 0.00% | 0.00% | 2.94% | 0.00% |

## Hand-written ordinary mail

59 invented but ordinary messages (receipts, sign-in codes, notices). The number is how many each filter flags; lower is better. spamml's authors knew the kinds of mail it had flagged before, so this set is not fully blind for it.

| filter | default cut-off | 0.5% target cut-off |
|---|---|---|
| spamml 0.1.0 | 3 of 59 | 21 of 59 |
| Mailflare rules | 0 of 59 | 0 of 59 |
| Mailflare rules + spamml | 0 of 59 | 3 of 59 |
| SpamAssassin, as installed | 0 of 59 | 0 of 59 |
| SpamAssassin + word learner | 1 of 59 | 8 of 59 |
| Rspamd, as installed | 3 of 59 | 0 of 59 |
| Rspamd + word learner | 6 of 59 | 2 of 59 |
| Bogofilter | 25 of 59 | 34 of 59 |
| RoBERTa spam | 31 of 59 | 10 of 59 |
| BERT-tiny Enron | 45 of 59 | 2 of 59 |
| DistilBERT phishing | 32 of 59 | 6 of 59 |

## Speed and memory

One filter at a time on an Apple M1 laptop with 8 GB, the same 1,000 grouped-test messages, after warm-up (SpamAssassin and Rspamd: once the daemon answered, with no warm-up messages). Other system programs were running (load about 4 to 5), so treat times as rough.

- spamml and Mailflare rules: Node 26, one core. Rules times include their database lookups.
- Bogofilter: a new process per message, as it is normally run.
- AI models: Python 3.12, PyTorch 2.16 on the CPU with 4 threads, one message at a time.
- SpamAssassin and Rspamd: daemon mode inside a Linux virtual machine (Docker), one request at a time, container start not counted. "Start-up" is how long the daemon took to be ready.

| filter | median ms | 90% under | 95% under | start-up | peak memory |
|---|---|---|---|---|---|
| spamml 0.1.0 | 0.22 | 0.65 | 0.93 | 133 ms | 273 MB |
| Mailflare rules | 0.42 | 0.64 | 0.80 | - | 231 MB |
| Mailflare rules + spamml | 0.69 | 1.33 | 1.74 | - | 296 MB |
| SpamAssassin, as installed | 36.68 | 99.56 | 142.22 | 1091 ms | 271 MB |
| SpamAssassin + word learner | 41.06 | 108.17 | 155.38 | 1021 ms | 276 MB |
| Rspamd, as installed | 1.32 | 3.44 | 5.36 | 1172 ms | 243 MB |
| Rspamd + word learner | 2.22 | 5.73 | 8.77 | 1163 ms | 600 MB |
| Bogofilter | 6.23 | 11.52 | 15.28 | - | 175 MB |
| RoBERTa spam | 96.99 | 173.98 | 179.27 | 4714 ms | 801 MB |
| BERT-tiny Enron | 4.23 | 11.76 | 15.94 | 3518 ms | 401 MB |
| DistilBERT phishing | 45.67 | 86.69 | 92.16 | 4890 ms | 634 MB |

Accuracy runs for the AI models used the laptop's graphics chip. On 200 messages per model the processor gave the same decisions (scores within 0.00003). One model's weight file crashes PyTorch on the processor unless the weights are copied after loading; the benchmark copies them.

## Not covered

- Gmail and Outlook: their filters cannot be run on a test set.
- Live checks (blocklists, SPF, DKIM, contacts, a user's own training over time).
- Tuning of any rival beyond its word learner and cut-off.

## How to repeat

The benchmark code and saved scores are kept with the training project and are not part of this repository yet. The test mail cannot be redistributed. In the benchmark folder:

```
node prepare.mjs && python check_leakage.py && node raw_extract.mjs
node score_spamml.mjs b && node score_spamml.mjs a && python check_reproduce.py
sh train_bogo.sh && node score_bogo.mjs b && node score_bogo.mjs a
node score_rules.mjs b && node score_rules.mjs a
python download_models.py && sh score_ai.sh
docker buildx build --load -t spamml-bench-sa docker/sa && docker buildx build --load -t spamml-bench-rspamd docker/rspamd
sh run_all_docker.sh
python check_device.py && python speed.py
python report.py --write <library folder>   # rebuilds every table from the saved scores
```
