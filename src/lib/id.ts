/** Random unique id (crypto.randomUUID is available in all supported browsers). */
export const createId = (): string => crypto.randomUUID();
