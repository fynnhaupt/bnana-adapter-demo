import { onConsole } from '../lib/console';
import { getClock } from './clock';

/**
 * An hour of the game takes two minutes. So the clouds come after 2 minutes, and the storm after 13: the
 * phones warn of it 10 minutes before. It lasts for 4 minutes, and so does the rain after it.
 */
const PLAN: AmericasmWeatherPlanEntry[] = [
  { weather: 'EXTRASUNNY', hours: 1 },
  { weather: 'OVERCAST', hours: 5.5 },
  { weather: 'THUNDER', hours: 2 },
  { weather: 'RAIN', hours: 2 },
  { weather: 'CLEAR', hours: 1 }
];

export function startDemoPlan(this: void): void {
  onConsole('demo_weather', '[off]', ([state]) => {
    if (state !== undefined && state !== 'off') return undefined;
    const isOn = state === undefined;
    if (!SetWeatherPlan(isOn ? PLAN : undefined)) return 'The server did not take the plan.';
    if (!isOn) return 'The plan for the weather has ended. The weather stays as it is.';
    if (GetWeatherForecast() === undefined) {
      return 'The weather has a plan, but the server has no control of the weather, so nobody sees it.';
    }
    if (getClock()?.speed === 0) {
      return 'The weather has a plan, but it waits, as the clock of the server stands still.';
    }
    return 'It is sunny now. Clouds come in 2 minutes, a storm in 13, rain in 17 and the sun in 21.';
  });
}
