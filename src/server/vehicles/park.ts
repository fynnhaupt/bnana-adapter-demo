import { tell } from '../lib/data';
import { getNow } from '../lib/values';
import { getPlace } from '../world';
import { GARAGE, getGarage, getGarages, type OwnedVehicle } from './owned';

function putInGarage(this: void, characterId: string, one: OwnedVehicle): void {
  one.netId = undefined;
  one.vehicle = { ...one.vehicle, state: 'garage', spot: getPlace(GARAGE), since: getNow() };
  tell(characterId, 'vehicles', 'vehicleChanged', { vehicle: one.vehicle });
}

/** Takes the vehicles of a character out of the world and into the garage. Returns how many. */
export function park(this: void, characterId: string): number {
  let count = 0;
  for (const one of getGarage(characterId).owned) {
    if (one.netId === undefined) continue;
    DeleteServerVehicle(one.netId);
    putInGarage(characterId, one);
    count += 1;
  }
  return count;
}

/**
 * Puts vehicles into the garage that are gone from the world, for example because another script deleted
 * them. One that is still being made has no `netId` yet, so it isn't taken for gone.
 */
export function parkVanished(this: void): void {
  for (const [characterId, { owned }] of getGarages()) {
    for (const one of owned) {
      if (one.netId !== undefined && GetSpawnedVehicleState(one.netId) === undefined) {
        putInGarage(characterId, one);
      }
    }
  }
}
