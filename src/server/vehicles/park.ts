import { tell } from '../lib/data';
import { getNow } from '../lib/values';
import { getPlace } from '../world';
import { GARAGE, getGarage } from './owned';

/** Takes the vehicles of a character out of the world and into the garage. Returns how many. */
export function park(this: void, characterId: string): number {
  let count = 0;
  for (const one of getGarage(characterId).owned) {
    if (one.netId === undefined) continue;
    DeleteServerVehicle(one.netId);
    one.netId = undefined;
    one.vehicle = { ...one.vehicle, state: 'garage', spot: getPlace(GARAGE), since: getNow() };
    tell(characterId, 'vehicles', 'vehicleChanged', { vehicle: one.vehicle });
    count += 1;
  }
  return count;
}
