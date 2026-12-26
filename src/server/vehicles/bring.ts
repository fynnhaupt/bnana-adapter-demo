// "Bring it here": takes the fee and puts the vehicle in front of the player, or does neither.

import type { ActionHandler, VehiclesDomain } from '@bnana-phone/contracts';
import { canPay, pay } from '../bank';
import { answerOnce } from '../lib/once';
import { getNow } from '../lib/values';
import { getGarage, type OwnedVehicle } from './owned';

export const BRING_FEE = 150;

const AHEAD = 5; // m
/** So long the server has to make the vehicle. It takes a tick or two. */
const PATIENCE = 1000; // ms
const LOOK_EVERY = 40; // ms

const onTheWay = new Set<OwnedVehicle>();

/** Puts the vehicle into the world and waits until it is there. Nothing if that doesn't work. */
function spawn(this: void, source: number, { model, vehicle }: OwnedVehicle): number | undefined {
  const [x, y, z] = GetPlayerCoords(source);
  if (x === undefined || y === undefined || z === undefined) return undefined;

  const heading = GetPlayerHeading(source) ?? 0;
  const netId = SpawnServerVehicle(
    model,
    x - Math.sin(heading) * AHEAD,
    y + Math.cos(heading) * AHEAD,
    z,
    heading,
    {
      plate: vehicle.plate,
      color_primary: tonumber(vehicle.paint.slice(1), 16),
      routing_bucket: GetPlayerRoutingBucket(source)
    }
  );
  // 0 if there is too much to do. The server can also refuse it a moment later.
  if (netId === 0) return undefined;
  for (let waited = 0; waited < PATIENCE; waited += LOOK_EVERY) {
    if (GetSpawnedVehicleState(netId) !== undefined) return netId;
    Wait(LOOK_EVERY);
  }
  DeleteServerVehicle(netId);
  return undefined;
}

export const bringHere: ActionHandler<VehiclesDomain['actions']['bringHere']> = (
  player,
  { vehicleId },
  requestId
) =>
  answerOnce(player, 'bringHere', requestId, () => {
    const { characterId, source } = player;
    const wanted = getGarage(characterId).owned.find(({ vehicle }) => vehicle.id === vehicleId);
    if (wanted === undefined || wanted.vehicle.state !== 'garage' || onTheWay.has(wanted)) {
      return { ok: false, error: 'not-in-garage' };
    }
    if (!canPay(characterId, BRING_FEE)) return { ok: false, error: 'not-enough-money' };

    onTheWay.add(wanted);
    try {
      const netId = spawn(source, wanted);
      if (netId === undefined) return { ok: false, error: 'no-room' };

      // The money can be gone by now, as `spawn` waits. `pay` also tells the phone the new balance, which
      // isn't in the answer.
      if (!pay(characterId, BRING_FEE, `${wanted.vehicle.name} brought to you`, requestId)) {
        DeleteServerVehicle(netId);
        return { ok: false, error: 'not-enough-money' };
      }

      wanted.netId = netId;
      wanted.vehicle = {
        ...wanted.vehicle,
        state: 'outside',
        spot: { name: 'Where it was brought', position: GetSpawnedVehicleState(netId)?.pos },
        since: getNow()
      };
      return { ok: true, data: { vehicle: wanted.vehicle } };
    } finally {
      onTheWay.delete(wanted);
    }
  });
