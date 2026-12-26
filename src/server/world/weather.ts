import type { WeatherStep } from '@bnana-phone/contracts';
import { getNow } from '../lib/values';

type Condition = WeatherStep['condition'];

/** The weather of the game to that of the phone. Some also come with one of `SEASONS` at the end. */
const CONDITIONS: Record<string, Condition | undefined> = {
  EXTRASUNNY: 'sunny',
  CLEAR: 'sunny',
  NEUTRAL: 'sunny',
  AM_CLEAR: 'sunny',
  AM_SUNNY: 'sunny',
  CLEARING: 'partly-cloudy',
  CLOUDS: 'partly-cloudy',
  AM_MIXED: 'partly-cloudy',
  OVERCAST: 'cloudy',
  SMOG: 'cloudy',
  AM_CLOUDS: 'cloudy',
  AM_OVERCAST: 'cloudy',
  // The phone has no snow.
  SNOW: 'cloudy',
  SNOWLIGHT: 'cloudy',
  BLIZZARD: 'cloudy',
  XMAS: 'cloudy',
  RAIN: 'rain',
  AM_DRIZZLE: 'rain',
  AM_SHOWER: 'rain',
  AM_RAIN: 'rain',
  AM_HEAVYRAIN: 'rain',
  THUNDER: 'storm',
  HALLOWEEN: 'storm',
  AM_TROPICAL_STORM: 'storm',
  AM_HURRICANE: 'storm',
  FOGGY: 'fog',
  AM_FOG: 'fog',
  AM_VERYFOGGY: 'fog',
  AM_PATCHYMIST: 'fog'
};
const SEASONS = ['_SP', '_SU', '_AU', '_W'];

/** The weather now and since when. The server doesn't know what comes next. */
let current: WeatherStep | undefined;

function getCondition(this: void, name: string): Condition | undefined {
  const season = SEASONS.find((ending) => name.endsWith(ending));
  const plain = season === undefined ? name : name.slice(0, -season.length);
  // There are several of these.
  return plain.startsWith('AM_THUNDER') ? 'storm' : CONDITIONS[plain];
}

/** Empty while the weather isn't known. */
export function getForecast(this: void): WeatherStep[] {
  return current === undefined ? [] : [current];
}

/** Looks at the weather of the server. `true` if it has changed. */
export function readWeather(this: void): boolean {
  const name = GetWorldWeather();
  const condition = name === undefined ? undefined : getCondition(name);
  if (condition === current?.condition) return false;
  current = condition === undefined ? undefined : { startsAt: getNow(), condition };
  return true;
}
