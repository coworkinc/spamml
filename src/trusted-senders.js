/*!
 * Trusted senders. This file's sender list is licensed under the Apache License 2.0 (LICENSE-APACHE-2.0).
 *
 * PUBLISHED is a hand-picked selection (recognisable services, banks, shops, delivery firms and government bodies),
 * copied and reformatted in 2026-12 from two lists under the Apache License 2.0:
 *   - Apache SpamAssassin, rules/60_welcomelist_auth.cf. This product includes software developed by the Apache
 *     Software Foundation (http://www.apache.org/). https://github.com/apache/spamassassin
 *   - Rspamd, conf/maps.d/dmarc_whitelist.inc and spf_dkim_whitelist.inc. https://github.com/rspamd/rspamd
 * Changes from the originals: entries removed, both lists merged, the notation below. A fixed copy: nothing is fetched.
 * HAND is spamml's own: domains neither list has, each with a public DMARC record.
 */
// Never add public mailboxes (gmail.com), shared sending services (sendgrid.net) or hosts of what users write.
// Notation: `x.com` the domain and anything under it; `=x.com` that domain only; `*.x.com` only under it;
// `a@x.com` one address.

const PUBLISHED = `
	*.aa.com *.adidas.com *.aexp.com *.amtrak.com *.anthem.com *.avis.com *.barnesandnoble.com *.canon.com *.capitaloneemail.com *.cvs.com *.digicert.com
	*.digitalocean.com *.discover.com *.dominos.com *.doordash.com *.enterprise.com *.epicgames.com *.fafsa.gov *.fda.gov *.flyfrontier.com *.geico.com
	*.grammarly.com *.grubhub.com *.hertz.com *.hhs.gov *.homedepotemail.com *.hp.com *.hyatt.com *.ihg.com *.ikea-usa.com *.in.gov *.instacart.com
	*.jcpenney.com *.lowesforpros.com *.macys.com *.microsoftrewards.com *.mozilla.org *.nike.com *.nintendo.com *.nordstrom.com *.norton.com
	*.officedepot.com *.opendns.com *.paypalcredit.com *.progressive.com *.redhat.com *.regions.com *.rei.com *.roku.com *.samsclub.com *.schwab.com
	*.servicenow.com *.sonicwall.com *.spirit-airlines.com *.sprint.com *.staples.com *.suntrust.com *.teamviewer.com *.tpr.gov.uk *.travelocity.com
	*.tripadvisor.com *.uhc.com *.uscourts.gov *.usda.gov *.venmo.com *.vzw.com *.walgreens.com *.wayfair.com *.wellsfargoemail.com *.windows.com
	*.xbox.com 18f.gov 1password.com 9-11commission.gov 911.gov =account.wise.com =accounts.google.com =firsttennessee.com =gov.uk =lastpass.com
	=lists.in.gov =logmein.com =mozillafoundation.org =statefarm.com =theupsstore.com =ticketmaster.com aberdeenshire.gov.uk abilityone.gov
	access-board.gov acquisition.gov acus.gov ada.gov adf.gov adidas.co.kr adidas.com.au adidas.com.br adidas.com.hk adidas.fi adidas.fr admongo.gov
	adobe.com aerocivil.gov.co agingstats.gov ahcpr.gov aids.gov airbnb.co.uk airbnb.com airbnb.de airbnb.fr airnow.gov airtel.in alibaba.com
	aliexpress.com alipay.com ally.com alzheimers.gov amazon.ca amazon.cn amazon.co.jp amazon.co.uk amazon.com amazon.com.br amazon.de amazon.es amazon.fr
	amazon.in amazon.it amberalert.gov americanexpress.com americanexpress@aexpfeedback.com ameslab.gov android.com angus.gov.uk annapolis.gov
	anstaskforce.gov apache.org apple.com apple.com.au apple.com.cn apps.gov archives.gov arctic.gov arionbanki.is asic.gov.au asos.com atf.gov att.com
	avast.com avg.com axisbank.com bank.lv bankofamerica.com barclaycard.co.uk barclays.co.uk barclays.com battle.net benefits.gov bioethics.gov
	biometrics.gov biopreferred.gov bjs.gov blizzard.com blog.gov.uk bloomberg.com bls.gov boemre.gov bolsover.gov.uk bolton.gov.uk booking.com
	bounce@ryanairemail.com bournemouth.gov.uk bpa.gov bridgend.gov.uk brighton-hove.gov.uk britishembassy.gov.uk broadbandmap.gov bromley.gov.uk bt.com
	bts.gov business.gov caerphilly.gov.uk caixa.gov.br campaign.gov.uk cancer.gov cannockchasedc.gov.uk capitalone.co.uk capitalone.com cardiff.gov.uk
	cbp.gov cdfifund.gov cdiscount.com centralbedfordshire.gov.uk ceredigion.gov.uk cesg.gov.uk cfda.gov cfo.gov challenge.gov chase.com chcoc.gov
	childstats.gov cio.gov cisco.com citi.com citibank.ae citibank.co.in citibank.co.uk citibank.com.my citibank.hu citibank.pl cloud.gov cloudflare.com
	cms.gov co-operativebank.co.uk collegedrinkingprevention.gov companies-house.gov.uk comuneap.gov.it conab.gov.br confirmation@aircanada.ca
	copeland.gov.uk cosla.gov.uk costco.com courtservice.gov.uk coventry.gov.uk cre.gov.uk csosa.gov cuidadodesalud.gov culturarecreacionydeporte.gov.co
	customs.gov.my customs.gov.ua cybercrime.gov danskebank.dk danskebank.fi danskebank.ie danskebank.no dartford.gov.uk dartmoor.gov.uk
	dataprotection.gov.uk daventrydc.gov.uk dell.com delta.com denbighshire.gov.uk deutsche-bank.de deutschebank.be deutschebank.co.in dh.gov.uk dhl.com
	dhs.gov digital.gov digitalgov.gov digitalliteracy.gov disability.gov disability.gov.uk discovercard.com dnfsb.gov docker.com doe.gov doioig.gov
	dol.gov doleta.gov drought.gov drugabuse.gov dsns.gov.ua dtv.gov dudley.gov.uk e-verify.gov eastdunbarton.gov.uk eaststaffsbc.gov.uk
	eastsuffolk.gov.uk ebay.be ebay.ca ebay.ch ebay.co.uk ebay.com ebay.com.au ebay.de ebay.es ebay.fr ebay.in ebay.it ebay.se economy.gov.tr
	econsumer.gov ed.gov eftps.gov ehsni.gov.uk eia.gov ejob.gov.tw ems.gov energystar.gov erewash.gov.uk essex-fire.gov.uk etsy.com evernote.com
	everychildmatters.gov.uk evus.gov expedia.com facebook.com fbi.gov fcc.gov fco.gov.uk fdic.gov feb.gov federalreserve.gov fedex.com fedramp.gov
	fedshirevets.gov feedthefuture.gov fema.gov ferc.gov fhfa.gov fhfaoig.gov fidelity.com fife.gov.uk financialresearch.gov financialstability.gov
	firstnet.gov firstresponder.gov fishwatch.gov fitness.gov fletc.gov fmc.gov fmcs.gov foia.gov food.gov.uk fordlibrarymuseum.gov foreignassistance.gov
	foreigntrade.gov.tr franklinwi.gov ftc.gov ftccomplaintassistant.gov gap.com getsmartaboutdrugs.gov gibraltar.gov.uk github.com gitlab.com
	globalentry.gov globalhealth.gov globe.gov gloucestershire.gov.uk goes-r.gov googlealerts-noreply@google.com googleplay-noreply@google.com gsa.gov
	gsaadvantage.gov gsaauctions.gov gsaig.gov gtbank.com guideline.gov guidelines.gov gwynedd.gov.uk hambleton.gov.uk harp.gov hawaiicounty.gov
	hdfcbank.com healthcare.gov healthypeople.gov hertfordshire.gov.uk highland.gov.uk highwaycode.gov.uk hillingdon.gov.uk hilton.com hiv.gov hmrc.gov.uk
	homedepotreceipt@homedepot.com homeoffice.gov.uk homesales.gov hotels.com hounslow.gov.uk howto.gov hru.gov huduser.gov hurricanes.gov iba.gov.au
	ice.gov icicibank.com idmanagement.gov ikea.ch ikea.co.uk ikea.com ikea.de ikea.fr ikea.nl ikea.pl incometaxindiaefiling.gov.in ing.com inl.gov
	inlandrevenue.gov.uk insolvency.gov.uk instagram.com insurekidsnow.gov invasivespeciesinfo.gov investor.gov irda.gov.in itunes.com jccbi.gov
	jimmycarterlibrary.gov jpmorgan.com judiciary.gov.uk justice.gov justice.gov.az justice.gov.uk jyskebank.dk kayak.com kent.gov.uk kids.gov
	kingston.gov.uk klarna.com klarna.se kpk.gov.pl lacoast.gov landsbanki.is lanl.gov lbhf.gov.uk lcd.gov.uk learningcurve.gov.uk leeds.gov.uk
	lichfielddc.gov.uk lincoln.gov.uk lincolnshire.gov.uk llnl.gov lloydsbank.com locatorplus.gov louisvilleco.gov lufthansa.com mandtbank.com mcc.gov
	mcga.gov.uk mchenrycountyil.gov mecknc.gov medicaid.gov medicare.gov mercadolibre.com.ar mercadolivre.com.br merseyfire.gov.uk merthyr.gov.uk
	messenger.com microsoft.com microsoftonline.com middlesbrough.gov.uk midlothian.gov.uk mincit.gov.co minhacienda.gov.co mintic.gov.co mns.gov.ua
	mod.gov.az molisa.gov.vn motinfo.gov.uk msha.gov mspb.gov msport.gov.pl murfreesborotn.gov mymoney.gov myplate.gov myra.gov n-kesteven.gov.uk
	n-somerset.gov.uk nads.gov.ua namus.gov nasa.gov nationalarchives.gov.uk nationalservice.gov nationsreportcard.gov nbr.gov.bd ncifcrf.gov ncpw.gov
	nctb.gov.bd ne-derbyshire.gov.uk nea.gov nelincs.gov.uk netflix.com newegg.com newmoney.gov nga.gov ngu.gov.ua nhtsa.gov nidw.gov.bd nij.gov
	nio.gov.uk niscc.gov.uk nist.gov nixonlibrary.gov nkh.gov.hu no-reply@enterprise.com no-reply@flyfrontier.com noaa.gov nordea.com nordea.dk nordea.fi
	nordea.no nordea.se noreply@google.com noreply@wise.com north-ayrshire.gov.uk north-norfolk.gov.uk northlincs.gov.uk norwich.gov.uk
	nottinghamcity.gov.uk nrc-gateway.gov nrc.gov nrel.gov nsf.gov nsopr.gov nsopw.gov nwtrb.gov nytimes.com ofcm.gov office.com omb.gov ombudsman.gov.tr
	onedrive.com onguardonline.gov openinternet.gov ordsvy.gov.uk ornl.gov oshrc.gov osti.gov overstock.com oxfordshire.gov.uk paauditor.gov
	pandemicflu.gov passport.gov.uk paymentaccuracy.gov paypal.be paypal.ca paypal.cn paypal.co.il paypal.co.uk paypal.com paypal.com.au paypal.com.br
	paypal.com.mx paypal.de paypal.dk paypal.es paypal.fr paypal.it paypal.nl paypal.se paytm.com pbgc.gov pc.gov.au penanghill.gov.my pepfar.gov
	performance.gov pinterest.com pkc.gov.uk plymouth.gov.uk pm.gov.uk pmf.gov pmi.gov pncbank.com priceline.com prospertx.gov psc.gov punjab.gov.in
	rbkc.gov.uk ready.gov reaganlibrary.gov redbridge.gov.uk reginfo.gov regulations.gov reisebank.de renfrewshire.gov.uk rentonwa.gov reportband.gov
	richmond.gov.uk rivers.gov rkn.gov.ru ros.gov.uk roundrocktexas.gov royalmail.com rushcliffe.gov.uk sacn.gov.uk safercar.gov samhsa.gov
	sanmarcostx.gov sbir.gov sc-noreply@google.com scdhhs.gov science360.gov sciencebase.gov scijinks.gov sec.gov secretservice.gov section508.gov
	secureworks.com senate.gov seniorcorps.gov serpro.gov.br service.gov.uk sftool.gov shetland.gov.uk shopify.com shropshire-cc.gov.uk sigtarp.gov
	skype.com slack.com smart.gov smida.gov.ua smokefree.gov solardecathlon.gov south-ayrshire.gov.uk southwest.com spotify.com srs.gov staffordbc.gov.uk
	stat.gov.az steampowered.com stedmundsbury.gov.uk sthelens.gov.uk stopalcoholabuse.gov stopfraud.gov studentloans.gov suffolkcc.gov.uk
	suncorpbank.com.au surestart.gov.uk sutton.gov.uk swansea.gov.uk symantec.com target.com tauntondeane.gov.uk tda.gov.uk tdk.gov.tr tdscpc.gov.in
	telework.gov tenders.gov.au tfhrc.gov thecoolspot.gov thinkroadsafety.gov.uk tiaabank.com tickets@amtrak.com tokopedia.com tomsk.gov.ru torbay.gov.uk
	tradingstandards.gov.uk treas.gov tsa.gov tst.gov.br tuba.gov.tr turystyka.gov.pl twitch.tv twitter.com uber.com ucrdatatool.gov udall.gov
	ukvisas.gov.uk unicor.gov uniras.gov.uk ups.com us-cert.gov usa.gov usaa.com usadf.gov usaid.gov usap.gov usbank.com uscg.gov usconsulate.gov
	usmission.gov usphs.gov uspis.gov usps.com usps.gov ustreas.gov vaccines.gov valeofglamorgan.gov.uk verizon.com verizonwireless.com visa.co.uk
	visa.com visa.com.ar visa.com.br visa.com.cn visa.com.tw visa.pl vistacampus.gov vmc.gov.in vmware.com voa.gov.uk volunteer.gov vote.gov walmart.com
	walsall.gov.uk wandsworth.gov.uk wartimecontracting.gov warwickdc.gov.uk wealden.gov.uk wellingtonfl.gov wellsfargo.com west-lindsey.gov.uk
	westernunion.com westlothian.gov.uk whatsapp.com whistleblowers.gov wirral.gov.uk wlga.gov.uk womenshealth.gov wrexham.gov.uk wrp.gov york.gov.uk
	youth.gov youthrules.gov youtube.com zappos.com zionsbank.com zoom.us
`;

const HAND = `
	amazon.com.au anz.com atlassian.com bbva.es bestbuy.com binance.com bitbucket.org bnpparibas.fr bradesco.com.br caixabank.com coinbase.com
	commbank.com.au commerzbank.de correos.es dhl.de dpd.co.uk figma.com grab.com heroku.com hsbc.co.uk hsbc.com ing.de itau.com.br japanpost.jp
	lloydsbank.co.uk lyft.com meta.com monzo.com mufg.jp n26.com nab.com.au natwest.com netlify.com notion.so npmjs.com nubank.com.br rbc.com revolut.com
	santander.co.uk santander.es scotiabank.com shopee.vn smbc.co.jp societegenerale.fr squareup.com stripe.com td.com techcombank.com.vn vercel.com
	vietcombank.com.vn westpac.com.au zalando.de
`;

const ENTRIES = new Set(`${PUBLISHED} ${HAND}`.split(/\s+/).filter(Boolean));

// `a@x.com` or `Name <a@x.com>`, lower-cased. Anything else, such as two addresses in one string, is no address.
function address(value) {
	if (typeof value !== "string" || value.length > 1000) return "";
	const trimmed = value.trim();
	const header = trimmed.match(/^(?:"(?:[^"\\]|\\.)*"|[^<"]+)?\s*<([^>]+)>$/);
	const found = (header ? header[1] : trimmed).trim().toLowerCase();
	return /^[^\s<>(),;:"@]+@[^\s<>(),;:"@]+$/.test(found) ? found : "";
}

function listed(email, entries) {
	const host = email.slice(email.lastIndexOf("@") + 1);
	if (entries.has(email) || entries.has(`=${host}`)) return true;
	const labels = host.split(".");
	return labels.some((_, index) => {
		const suffix = labels.slice(index).join(".");
		return entries.has(suffix) || (index > 0 && entries.has(`*.${suffix}`));
	});
}

/** True when the address is on the built-in list. It says nothing about whether the sender is real. */
export function isTrustedSender(value) {
	const email = address(value);
	return !!email && listed(email, ENTRIES);
}

// The caller's own list: addresses and domains. A domain covers what is under it; a bare ending such as `com` is ignored.
export function isOnUserList(value, list) {
	const email = address(value);
	if (!email || !Array.isArray(list)) return false;
	const entries = new Set();
	for (const item of list) {
		if (typeof item !== "string") continue;
		const entry = item.trim().toLowerCase();
		if (/^(?:[^\s@]+@)?[^\s@.*=]+(?:\.[^\s@.*=]+)+$/.test(entry)) entries.add(entry);
	}
	return listed(email, entries);
}
