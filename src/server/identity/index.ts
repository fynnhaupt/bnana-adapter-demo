// Which character plays: here one for each account, and its number comes from `bnana-phone-data`.
//
// With a framework, take the id, the name and, if it has them, the number of the character from there. If a
// player can change the character, call `getData().playerChanged(source)` after each change.

import type { Identity, IdentityProvider } from '@bnana-phone/contracts';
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
    name: GetPlayerName(source) ?? 'Somebody'
  };
}

const identity: IdentityProvider = {
  contract: 1,
  load,
  // `bnana-phone-data` knows the numbers it gave itself. A framework with its own looks for them here, also
  // for characters who aren't on the server. Compare only the digits.
  findByNumber: () => undefined
};

export function startIdentity(this: void): void {
  onDataStart(() => {
    getData().provideIdentity(identity);
  });
}
