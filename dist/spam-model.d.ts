export type SpamModelInput = {
	subject?: string | null;
	text?: string | null;
	html?: string | null;
	fromAddr?: string | null;
	replyTo?: string | null;
	attachments?: ReadonlyArray<{ filename?: string | null; type?: string | null; mimeType?: string | null }>;
	/** `true` only after your own mail server confirmed DMARC for the From address. spamml cannot check this. */
	senderVerified?: boolean;
	/** The user's own trusted addresses and domains. Used only with `senderVerified`. */
	trustedSenders?: ReadonlyArray<string>;
};

export type SpamModelResult = {
	/** Chance that the message is unwanted, 0 to 1. */
	probability: number;
	kind: "ham" | "spam" | "phishing";
	flagged: boolean;
	threshold: number;
	reasons: string[];
	/** Present when the sender is verified and on a trusted list: the mail is not flagged. */
	trusted?: true;
};

export const threshold: number;
export function score(email: SpamModelInput): SpamModelResult;
/** `true` when the address is on the built-in list. It says nothing about whether the sender is real. */
export function isTrustedSender(address: string): boolean;
