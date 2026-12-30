// The city: its clock and weather, which follow the server, its places and its next restart. And what the
// status bar of each phone shows.

import type { Provider } from '@bnana-phone/contracts';
import { getData, onDataStart, tellAll } from '../lib/data';
import { getClock, readClock } from './clock';
import { startDemoPlan } from './demo-plan';
import { loadDevice, startDevice } from './device';
import { getPlaces } from './places';
import { getRestart, readRestart } from './restart';
import { getForecast, readWeather } from './weather';

export { getPlace } from './places';

const CHECK_EVERY = 5000; // ms

/** AmericasM has no event for any of it, so look every few seconds, and only tell what is new. */
function checkCity(this: void): void {
  const isClockNew = readClock();
  const clock = getClock();
  if (isClockNew && clock !== undefined) tellAll('world', 'clockChanged', { clock });
  if (readWeather()) tellAll('world', 'forecastChanged', { forecast: getForecast() });
  if (readRestart()) tellAll('world', 'restartChanged', { restartsAt: getRestart() });
}

const world: Provider<'world'> = {
  contract: 1,
  load: (player) => {
    // Also tells the others what is new, which the next check wouldn't notice any more.
    checkCity();
    return {
      city: 'Vice City',
      clock: getClock(),
      forecast: getForecast(),
      places: getPlaces(),
      restartsAt: getRestart(),
      device: loadDevice(player)
    };
  },
  actions: {}
};

export function startWorld(this: void): void {
  onDataStart(() => {
    getData().provide('world', world);
  });
  CreateThread(() => {
    while (true) {
      checkCity();
      Wait(CHECK_EVERY);
    }
  });
  startDevice();
  startDemoPlan();
}
