let created = 0;

/** The time in Unix milliseconds, as the phone wants it. Lua only knows whole seconds. */
export function getNow(this: void): number {
  return os.time() * 1000;
}

export function hoursAgo(this: void, hours: number): number {
  return getNow() - hours * 3_600_000;
}

/** An id that also differs from those before a restart. */
export function createId(this: void): string {
  created += 1;
  return `demo-${os.time()}-${created}`;
}
