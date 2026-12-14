/** Letters and digits without lookalikes (0/O, 1/I). Safe to use in the browser too. */
export const ACCESS_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ACCESS_CODE_LENGTH = 5;

function randomIndex(max: number): number {
  const buf = new Uint32Array(1);
  // Reject values that would bias the result.
  const limit = Math.floor(0x100000000 / max) * max;
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

export function generateAccessCode(): string {
  let code = "";
  for (let i = 0; i < ACCESS_CODE_LENGTH; i++) {
    code += ACCESS_CODE_ALPHABET[randomIndex(ACCESS_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeAccessCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidAccessCode(code: string): boolean {
  if (code.length !== ACCESS_CODE_LENGTH) return false;
  return [...code].every((ch) => ACCESS_CODE_ALPHABET.includes(ch));
}

export function generateSignInCode(): string {
  return String(randomIndex(1_000_000)).padStart(6, "0");
}

export function newId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
}
