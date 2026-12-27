// The vehicles of a character and where they are. With a framework, `owned.ts` is what you replace.

import type { Provider } from '@bnana-phone/contracts';
import { getCharacterId } from '../identity';
import { onConsole, toCount } from '../lib/console';
import { getData, onDataStart } from '../lib/data';
import { BRING_FEE, bringHere } from './bring';
import { checkDriving } from './driving';
import { payImpound } from './impound';
import { getGarage } from './owned';
import { park, parkVanished } from './park';
import { startRoom } from './room';

const CHECK_EVERY = 2000; // ms

const vehicles: Provider<'vehicles'> = {
  contract: 1,
  load: ({ characterId }) => {
    const { owned, drivingId } = getGarage(characterId);
    return {
      vehicles: owned.map(({ vehicle }) => vehicle),
      drivingId,
      bringFee: BRING_FEE,
      canPayImpound: true
    };
  },
  actions: { bringHere, payImpound }
};

export function startVehicles(this: void): void {
  startRoom();
  onDataStart(() => {
    getData().provide('vehicles', vehicles);
  });

  CreateThread(() => {
    while (true) {
      parkVanished();
      checkDriving();
      Wait(CHECK_EVERY);
    }
  });

  onConsole('demo_park', '<player id>', ([id]) => {
    const characterId = getCharacterId(toCount(id) ?? 0);
    if (characterId === undefined) return undefined;
    return `Vehicles of player ${id} that went back to the garage: ${park(characterId)}`;
  });
}
