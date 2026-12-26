// Says at each start what this resource is, so that nobody runs it by mistake.

export function startNotice(this: void): void {
  const name = GetCurrentResourceName();
  print(`${name}: This is a demo adapter, not for a server with players.`);
  print(`${name}: Money and vehicles are made up, and start anew with each restart of it.`);
}
