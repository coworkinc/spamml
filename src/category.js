// Sorts wanted mail into promotions, updates or personal, from the same word slots as the spam model.

import { header, blob } from "./category-data.js";
import { slotValue } from "./vector.js";

let model;

function load() {
	const binary = atob(blob);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	const { size, names } = header;
	if (bytes.length !== size * (3 + names.length)) throw new Error("Invalid category model");
	// Slot numbers are stored as steps from the one before, three bytes each.
	const at = new Map();
	for (let i = 0, slot = 0; i < size; i++) {
		slot += bytes[i * 3] | (bytes[i * 3 + 1] << 8) | (bytes[i * 3 + 2] << 16);
		at.set(slot, i);
	}
	return { at, weights: new Int8Array(bytes.buffer, size * 3) };
}

/** `words` is what `extract` returns. Gives null for a message without any wording. */
export function categorize(words) {
	if (!words.size) return null;
	model ??= load();
	const { names, bias, scale, size } = header;
	const sums = names.map(() => 0);
	for (const slot of words.keys()) {
		const i = model.at.get(slot);
		if (i === undefined) continue;
		for (let k = 0; k < names.length; k++) sums[k] += model.weights[k * size + i];
	}
	const value = slotValue(words) * scale;
	const logits = sums.map((sum, k) => sum * value + bias[k]);
	const most = Math.max(...logits);
	const shares = logits.map((logit) => Math.exp(logit - most));
	const total = shares.reduce((a, b) => a + b, 0);
	const best = logits.indexOf(most);
	return { category: names[best], categoryProbability: shares[best] / total };
}
