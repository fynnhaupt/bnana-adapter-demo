// Commands to try things out. They only work in the console of the server, never for a player.

/** `run` returns what to print, or nothing if the arguments make no sense. */
export function onConsole(
  this: void,
  command: string,
  usage: string,
  run: (this: void, args: string[]) => string | undefined
): void {
  RegisterCommand(command, (source, args) => {
    if (source !== 0) return;
    print(run(args) ?? `Usage: ${command} ${usage}`);
  });
}

/** A whole number from `min` to `max`. */
export function toWhole(
  this: void,
  text: string | undefined,
  min: number,
  max: number
): number | undefined {
  const count = tonumber(text ?? '');
  if (count === undefined || count < min || count > max || count % 1 !== 0) return undefined;
  return count;
}

const MAX_COUNT = 999_999_999;

/** A whole number from 1 to `MAX_COUNT`. */
export function toCount(this: void, text: string | undefined): number | undefined {
  return toWhole(text, 1, MAX_COUNT);
}
