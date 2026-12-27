// Who has which vehicles, only in memory: they start anew with the resource. A framework saves them instead.

import type { Vehicle } from '@bnana-phone/contracts';
import { getNow, hoursAgo } from '../lib/values';
import { getPlace } from '../world';

export interface OwnedVehicle {
  /** The name of its model in the game. */
  model: string;
  /** What the phone knows about it. */
  vehicle: Vehicle;
  /** Its id in the world while it is outside. */
  netId?: number;
}

export interface Garage {
  /** The one driven last first. */
  owned: OwnedVehicle[];
  drivingId?: string;
}

/** Of the place in `world`. */
export const GARAGE = 'garage-harbor';

const garages = new Map<string, Garage>();

// None starts outside, as it would only stand there in the phone, but not in the world.
function createGarage(this: void): Garage {
  const inGarage = { state: 'garage', spot: getPlace(GARAGE), since: hoursAgo(30) } as const;
  return {
    owned: [
      {
        model: 'comet',
        vehicle: {
          ...inGarage,
          id: 'sports-car',
          name: 'Sports car',
          plate: 'BNANA 1',
          kind: 'car',
          drawing: 'coupe',
          paint: '#d8b21f',
          fuel: 80,
          condition: 'Good'
        }
      },
      {
        model: 'sanchez',
        vehicle: {
          ...inGarage,
          id: 'dirt-bike',
          name: 'Dirt bike',
          plate: 'BNANA 2',
          kind: 'motorbike',
          drawing: 'dirt-bike',
          paint: '#2f7d4f',
          fuel: 55,
          condition: 'Muddy'
        }
      },
      {
        model: 'granger',
        vehicle: {
          id: 'off-roader',
          name: 'Off-roader',
          plate: 'BNANA 3',
          kind: 'truck',
          drawing: 'truck',
          paint: '#39424e',
          state: 'impounded',
          spot: getPlace('impound-lot'),
          since: hoursAgo(9),
          fuel: 35,
          condition: 'Good',
          impound: {
            reason: 'Parked in a driveway',
            fee: 300,
            // Soon, so that both can be tried: that it is too early, and paying.
            readyAt: getNow() + 5 * 60_000
          }
        }
      }
    ]
  };
}

export function getGarage(this: void, characterId: string): Garage {
  let garage = garages.get(characterId);
  if (garage === undefined) {
    garage = createGarage();
    garages.set(characterId, garage);
  }
  return garage;
}

/** A copy, as others may come while somebody goes through them and waits. */
export function getGarages(this: void): [characterId: string, garage: Garage][] {
  return [...garages];
}
