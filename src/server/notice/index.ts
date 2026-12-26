// Says at each start what this resource is, so that nobody runs the demo with players by mistake.

export function startNotice(this: void): void {
  const name = GetCurrentResourceName();
  print(`${name}: This is a demo adapter, not for a server with players.`);
  print(`${name}: It provides nothing yet, so the phone gets no data from it.`);
}
