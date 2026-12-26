// The way to `bnana-phone-data`, the only resource an adapter talks to. If your server runs a copy of it
// under another name, change the name here, in `types/exports.d.ts` and in `resource.toml`.

import type { AdapterDomain, AdapterExports, Domains, PhonePlayer } from '@bnana-phone/contracts';

const DATA = 'bnana-phone-data';

export function getData(this: void): AdapterExports {
  return exports[DATA];
}

/** Runs now, and again whenever the data resource restarts, as it has forgotten its adapter then. */
export function onDataStart(this: void, run: (this: void) => void): void {
  run();
  AddEventHandler('onResourceStart', (resourceName) => {
    if (resourceName === DATA) run();
  });
}

/** For news. What they tell has happened already, so a problem here must never stop the caller. */
function tryWithData(this: void, run: (this: void) => void): void {
  if (GetResourceState(DATA) !== 'started') return;
  try {
    run();
  } catch (problem) {
    print(`${GetCurrentResourceName()}: The phone didn't get the news: ${tostring(problem)}`);
  }
}

/** The player of a character, if they are on the server. */
export function findPlayer(this: void, characterId: string): PhonePlayer | undefined {
  let player: PhonePlayer | undefined;
  tryWithData(() => {
    player = getData().findPlayer(characterId);
  });
  return player;
}

/** News for a character. Whoever isn't on the server finds it in the next snapshot. */
export function tell<Name extends AdapterDomain, Key extends keyof Domains[Name]['events']>(
  this: void,
  characterId: string,
  domain: Name,
  event: Key,
  data: Domains[Name]['events'][Key]
): void {
  const player = findPlayer(characterId);
  if (player === undefined) return;
  tryWithData(() => {
    getData().push(domain, player.source, event, data);
  });
}

/** News for every phone. */
export function tellAll<Name extends AdapterDomain, Key extends keyof Domains[Name]['events']>(
  this: void,
  domain: Name,
  event: Key,
  data: Domains[Name]['events'][Key]
): void {
  tryWithData(() => {
    getData().push(domain, 'all', event, data);
  });
}
