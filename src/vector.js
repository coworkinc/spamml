// Turns the word slots of one message into the values the linear models see.
export const slotValue = (slots) => (slots.size ? 1 / Math.sqrt(slots.size) : 0);
