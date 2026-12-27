// Gets a vehicle out of the impound lot: takes the fee and puts it into the garage, or does neither.

import type { ActionHandler, VehiclesDomain } from '@bnana-phone/contracts';
import { pay } from '../bank';
import { answerOnce } from '../lib/once';
import { getNow } from '../lib/values';
import { getPlace } from '../world';
import { GARAGE, getGarage } from './owned';

export const payImpound: ActionHandler<VehiclesDomain['actions']['payImpound']> = (
  player,
  { vehicleId },
  requestId
) =>
  answerOnce(player, 'payImpound', requestId, () => {
    const { characterId } = player;
    const wanted = getGarage(characterId).owned.find(({ vehicle }) => vehicle.id === vehicleId);
    const impound = wanted?.vehicle.impound;
    if (wanted === undefined || wanted.vehicle.state !== 'impounded' || impound === undefined) {
      return { ok: false, error: 'not-impounded' };
    }
    if (getNow() < impound.readyAt) return { ok: false, error: 'not-ready' };

    // Nothing waits between the checks and the release. A framework that saves both in a database does it
    // in one transaction. `pay` also tells the phone the new balance, which isn't in the answer.
    if (!pay(characterId, impound.fee, `${wanted.vehicle.name} released`, requestId)) {
      return { ok: false, error: 'not-enough-money' };
    }
    wanted.vehicle = {
      ...wanted.vehicle,
      state: 'garage',
      spot: getPlace(GARAGE),
      since: getNow()
    };
    // Not above, as a spread in Lua doesn't see what is undefined.
    wanted.vehicle.impound = undefined;
    return { ok: true, data: { vehicle: wanted.vehicle } };
  });
