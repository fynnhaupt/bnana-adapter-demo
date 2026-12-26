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

const MAX_COUNT = 999_999_999;

/** A whole number from 1 to `MAX_COUNT`. */
export function toCount(this: void, text: string | undefined): number | undefined {
  const count = tonumber(text ?? '');
  if (count === undefined || count < 1 || count > MAX_COUNT || count % 1 !== 0) return undefined;
  return count;
}
