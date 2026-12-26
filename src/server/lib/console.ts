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

/** A whole number above 0. */
export function toCount(this: void, text: string | undefined): number | undefined {
  const count = tonumber(text ?? '');
  return count !== undefined && count >= 1 && count % 1 === 0 ? count : undefined;
}
