// Reads the packed weights and evaluates them.
// Tree packing follows webxtract (MIT, Copyright (c) 2026 Tae Kim), extended with
// full-precision thresholds and a direction for missing values.

// A plain loop: `Uint8Array.from` with a callback takes over ten times as long on a model this size.
function unpackBase64(text) {
	const binary = atob(text);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}

export function load(header, blob) {
	const bytes = unpackBase64(blob);
	const view = new DataView(bytes.buffer);
	const words = new Int8Array(bytes.buffer, 0, header.slots);
	const kind = new Int8Array(bytes.buffer, header.slots, header.slots);
	let offset = header.slots * 2;

	const feature = [], value = [], right = [], missingLeft = [], roots = [];
	const unpack = () => {
		const i = feature.length;
		const f = bytes[offset++];
		feature.push(f);
		if (f === 255) {
			value.push(view.getFloat32(offset, true));
			offset += 4;
			right.push(0);
			missingLeft.push(0);
			return;
		}
		value.push(view.getFloat64(offset, true));
		offset += 8;
		missingLeft.push(bytes[offset++]);
		right.push(0);
		unpack();
		right[i] = feature.length;
		unpack();
	};
	for (let t = 0; t < header.trees; t++) {
		roots.push(feature.length);
		unpack();
	}
	if (offset !== bytes.length) throw new Error("Invalid spam model");

	const index = Uint8Array.from(feature), values = Float64Array.from(value), jump = Uint32Array.from(right), missing = Uint8Array.from(missingLeft);
	return {
		words,
		kind,
		raw(x) {
			let sum = header.base;
			for (let t = 0; t < roots.length; t++) {
				let i = roots[t];
				while (index[i] !== 255) {
					const v = x[index[i]];
					i = (Number.isNaN(v) ? missing[i] : v <= values[i]) ? i + 1 : jump[i];
				}
				sum += values[i];
			}
			return sum;
		},
	};
}
