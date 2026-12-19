const CHARACTER_GROUPS = {
	lowercase: "abcdefghijklmnopqrstuvwxyz",
	numbers: "0123456789",
	symbols: "!@#$%^&*()_+~`|}{[]:;?><,./-=",
	uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
} as const;

export interface PasswordOptions {
	lowercase: boolean;
	uppercase: boolean;
	numbers: boolean;
	symbols: boolean;
	length: number;
}

export function generatePassword(options: PasswordOptions): {
	error: string | null;
	value: string;
} {
	const pool = (Object.keys(CHARACTER_GROUPS) as Array<keyof typeof CHARACTER_GROUPS>)
		.filter((key) => options[key])
		.map((key) => CHARACTER_GROUPS[key])
		.join("");

	if (!pool) return { error: "no-character-types", value: "" };

	const length = Math.min(64, Math.max(4, Number(options.length) || 16));
	const randomValues = new Uint32Array(length);
	crypto.getRandomValues(randomValues);

	let value = "";
	for (let index = 0; index < length; index += 1) {
		value += pool[randomValues[index] % pool.length];
	}
	return { error: null, value };
}

export function generateUuid(): string {
	if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
	const bytes = new Uint8Array(16);
	crypto.getRandomValues(bytes);
	bytes[6] = (bytes[6] & 0x0f) | 0x40;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;
	const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
	return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex
		.slice(8, 10)
		.join("")}-${hex.slice(10, 16).join("")}`;
}
