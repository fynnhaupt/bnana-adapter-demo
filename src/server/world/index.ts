// The city: its clock and weather, which follow the server, and its places.

import type { Provider } from '@bnana-phone/contracts';
import { getData, onDataStart, tellAll } from '../lib/data';
import { getClock, readClock } from './clock';
import { getPlaces } from './places';
import { getForecast, readWeather } from './weather';

export { getPlace } from './places';

const CHECK_EVERY = 5000; // ms

/** AmericasM has no event for either of them, so look every few seconds, and only tell what is new. */
function checkClockAndWeather(this: void): void {
  const isClockNew = readClock();
  const clock = getClock();
  if (isClockNew && clock !== undefined) tellAll('world', 'clockChanged', { clock });
  if (readWeather()) tellAll('world', 'forecastChanged', { forecast: getForecast() });
}

const world: Provider<'world'> = {
  contract: 1,
  load: () => {
    // Also tells the others what is new, which the next check wouldn't notice any more.
    checkClockAndWeather();
    return {
      city: 'Vice City',
      clock: getClock(),
      forecast: getForecast(),
      places: getPlaces()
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
      checkClockAndWeather();
      Wait(CHECK_EVERY);
    }
  });
}
