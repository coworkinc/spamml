export type SpamModelInput = {
	subject?: string | null;
	text?: string | null;
	html?: string | null;
	fromAddr?: string | null;
	replyTo?: string | null;
	attachments?: ReadonlyArray<{ filename?: string | null; type?: string | null; mimeType?: string | null }>;
};

export type SpamModelResult = {
	/** Chance that the message is unwanted, 0 to 1. */
	probability: number;
	kind: "ham" | "spam" | "phishing";
	flagged: boolean;
	threshold: number;
	reasons: string[];
};

export const threshold: number;
export function score(email: SpamModelInput): SpamModelResult;
