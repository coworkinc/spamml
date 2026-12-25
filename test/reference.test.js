// Compares this build with another build of the model on many invented messages.
// Runs only when SPAMML_REFERENCE names the other build's spam-model.js.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { score } from "../dist/spam-model.js";
import { messages } from "./messages.js";

const reference = process.env.SPAMML_REFERENCE;

test("scores match the reference build", { skip: !reference && "SPAMML_REFERENCE is not set" }, async (t) => {
	const other = await import(pathToFileURL(resolve(reference)).href);
	let largest = 0, flagged = 0;
	const kinds = new Set();
	const all = messages();
	for (const message of all) {
		const a = score(message), b = other.score(message);
		largest = Math.max(largest, Math.abs(a.probability - b.probability));
		assert.deepEqual(a, b);
		flagged += a.flagged ? 1 : 0;
		kinds.add(a.kind);
	}
	t.diagnostic(`${all.length} messages, ${flagged} flagged, kinds ${[...kinds].join("/")}, largest difference ${largest}`);
});
