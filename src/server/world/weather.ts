import type { WeatherStep } from '@bnana-phone/contracts';
import { getNow } from '../lib/values';
import { getClock } from './clock';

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

const HOUR = 3_600_000; // ms
/** So much the start of a step may differ from what the phones know, as `os.time` has only seconds. */
const TOLERANCE = 10_000; // ms

/** What the phones know: the weather now and since when, and what the server has planned after it. */
let forecast: WeatherStep[] = [];

function getCondition(this: void, name: string): Condition | undefined {
  const season = SEASONS.find((ending) => name.endsWith(ending));
  const plain = season === undefined ? name : name.slice(0, -season.length);
  // There are several of these.
  return plain.startsWith('AM_THUNDER') ? 'storm' : CONDITIONS[plain];
}

/** The weather now, and what comes next if the server has a plan (`SetWeatherPlan`). */
function getPlan(this: void): AmericasmWeatherForecastEntry[] {
  // The plan goes by the clock of the city: while that stands still, nobody knows when the next step comes.
  const speed = getClock()?.speed ?? 0;
  const plan = GetWeatherForecast();
  if (plan !== undefined) return speed > 0 ? plan : plan.slice(0, 1);
  const weather = GetWorldWeather();
  return weather === undefined ? [] : [{ weather, startsIn: 0 }];
}

/** Since when it is like this. The phones know it already if it has lasted, or came as planned. */
function getStart(this: void, condition: Condition, now: number): number {
  const known = forecast.find(
    (step) => step.condition === condition && step.startsAt <= now + TOLERANCE
  );
  return Math.min(known?.startsAt ?? now, now);
}

function buildForecast(this: void): WeatherStep[] {
  const now = getNow();
  const speed = getClock()?.speed ?? 0;
  const steps: WeatherStep[] = [];
  for (const { weather, startsIn } of getPlan()) {
    const condition = getCondition(weather);
    // Without this step, the one before would seem to last longer. So the forecast ends here.
    if (condition === undefined) break;
    if (steps.length === 0) {
      steps.push({ startsAt: getStart(condition, now), condition });
    } else if (steps[steps.length - 1].condition !== condition) {
      steps.push({ startsAt: now + (startsIn * HOUR) / speed, condition });
    }
  }
  return steps;
}

function looksSame(this: void, a: WeatherStep[], b: WeatherStep[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      ({ startsAt, condition }, index) =>
        condition === b[index].condition && Math.abs(startsAt - b[index].startsAt) <= TOLERANCE
    )
  );
}

/** Empty while the weather isn't known, and only the weather now without a plan. */
export function getForecast(this: void): WeatherStep[] {
  return forecast;
}

/** Looks at the weather and the plan of the server, after `readClock`. `true` if the phones have to know. */
export function readWeather(this: void): boolean {
  const next = buildForecast();
  if (looksSame(next, forecast)) return false;
  forecast = next;
  return true;
}
