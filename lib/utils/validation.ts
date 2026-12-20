const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Lowercase only, as Postgres and `crypto.randomUUID()` produce them.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isEmail(value: string): boolean {
  return EMAIL.test(value);
}

export function isUuid(value: string): boolean {
  return UUID.test(value);
}
