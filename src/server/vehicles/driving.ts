// Notices when somebody gets into one of their vehicles, and where they leave it.

import { findPlayer, tell } from '../lib/data';
import { getNow } from '../lib/values';
import { getGarages, type Garage, type OwnedVehicle } from './owned';

/** The own vehicle that a character drives right now. */
function findDriven(this: void, characterId: string, { owned }: Garage): OwnedVehicle | undefined {
  if (!owned.some(({ netId }) => netId !== undefined)) return undefined;
  const player = findPlayer(characterId);
  if (player === undefined) return undefined;
  const [netId, seat] = GetPlayerVehicle(player.source);
  return seat === 0 ? owned.find((one) => one.netId === netId) : undefined;
}

function saveSpot(this: void, characterId: string, left: OwnedVehicle): void {
  const position = left.netId === undefined ? undefined : GetSpawnedVehicleState(left.netId)?.pos;
  if (position === undefined) return;
  left.vehicle = {
    ...left.vehicle,
    spot: { name: 'Where you left it', position },
    since: getNow()
  };
  tell(characterId, 'vehicles', 'vehicleChanged', { vehicle: left.vehicle });
}

export function checkDriving(this: void): void {
  for (const [characterId, garage] of getGarages()) {
    const driven = findDriven(characterId, garage);
    const vehicleId = driven?.vehicle.id;
    if (vehicleId === garage.drivingId) continue;

    const left = garage.owned.find(({ vehicle }) => vehicle.id === garage.drivingId);
    garage.drivingId = vehicleId;
    if (driven !== undefined) {
      garage.owned = [driven, ...garage.owned.filter((one) => one !== driven)];
    }
    if (left !== undefined) saveSpot(characterId, left);
    tell(characterId, 'vehicles', 'drivingChanged', { vehicleId });
  }
}
