// Which character plays: here one for each account, and its number comes from `bnana-data`.
//
// With a framework, take the id, the name, the devices and, if it has them, the number of the character from there. Call
// `getData().playerChanged(source)` whenever a player changes the character or gets or loses a device.

import type { Identity, IdentityProvider } from '@bnana/contracts';
import { getData, onDataStart } from '../lib/data';

/** It must never change, as everything the phone saves belongs to it. So never use `source` or a name. */
export function getCharacterId(this: void, source: number): string | undefined {
  const account =
    GetPlayerIdentifierByType(source, 'cta') ?? GetPlayerIdentifierByType(source, 'license');
  return account === undefined ? undefined : `demo:${account}`;
}

function load(this: void, source: number): Identity | undefined {
  const characterId = getCharacterId(source);
  if (characterId === undefined) return undefined;
  return {
    characterId,
    number: getData().getNumber(characterId),
    name: GetPlayerName(source) ?? 'Somebody',
    // All there are, so everybody has what the server runs. With a framework, return only those that the
    // character owns, such as by its items. Without any, nothing opens. The README has an example.
    devices: ['phone', 'tablet']
  };
}

const identity: IdentityProvider = {
  contract: 1,
  load,
  // `bnana-data` knows the numbers it gave itself. A framework with its own looks for them here, also
  // for characters who aren't on the server. Compare only the digits.
  findByNumber: () => undefined
};

export function startIdentity(this: void): void {
  onDataStart(() => {
    getData().provideIdentity(identity);
  });
}
