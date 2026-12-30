import type { WeatherStep } from '@bnana-phone/contracts';
import { expect, test } from 'vitest';
import { startServer } from './game.ts';

type Server = Awaited<ReturnType<typeof startServer>>;

const MINUTE = 60_000;
const CLOCK = { hour: 12, minute: 0 };
/** An hour of the game takes two minutes, so the storm comes after 10 and the sun after 14. */
const PLAN = [
  { weather: 'CLEAR', hours: 2 },
  { weather: 'RAIN', hours: 3 },
  { weather: 'THUNDER', hours: 2 },
  { weather: 'CLEAR', hours: 1 }
];

/** A server whose weather is planned, with a player and a phone that has heard of it. */
async function startWithPlan(plan = PLAN) {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ ...CLOCK, weather: 'CLEAR' });
  server.advance(5000);
  server.planWeather(plan);
  server.advance(5000);
  return server;
}

const getForecasts = (server: Server) =>
  server.pushed
    .filter(({ event }) => event === 'forecastChanged')
    .map(({ data }) => data.forecast as WeatherStep[]);

const getConditions = (forecast: WeatherStep[]) => forecast.map(({ condition }) => condition);

/** The minutes from one step to the next, to a tenth. */
const getGaps = (forecast: WeatherStep[]) =>
  forecast
    .slice(1)
    .map(({ startsAt }, index) => Math.round((startsAt - forecast[index].startsAt) / 6000) / 10);

test('gives the phone the plan of the server in real time', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld(CLOCK);
  server.planWeather(PLAN);
  server.advance(40);

  const { forecast } = server.load(1, 'world');
  expect(getConditions(forecast)).toEqual(['sunny', 'rain', 'storm', 'sunny']);
  expect(getGaps(forecast)).toEqual([4, 6, 4]);
});

test('makes one step of the same weather for the phone', async () => {
  const server = await startWithPlan([
    { weather: 'CLEAR', hours: 1 },
    { weather: 'EXTRASUNNY', hours: 1 },
    { weather: 'RAIN', hours: 1 },
    { weather: 'AM_DRIZZLE', hours: 1 },
    { weather: 'FOGGY', hours: 1 }
  ]);

  const { forecast } = server.load(1, 'world');
  expect(getConditions(forecast)).toEqual(['sunny', 'rain', 'fog']);
  expect(forecast[2].startsAt - forecast[1].startsAt).toBeCloseTo(4 * MINUTE, -4);
});

test('tells the phones of a new plan once, and then of each step', async () => {
  const server = await startWithPlan();
  expect(getForecasts(server).map(getConditions)).toEqual([
    ['sunny'],
    ['sunny', 'rain', 'storm', 'sunny']
  ]);

  server.advance(3 * MINUTE);
  expect(getForecasts(server)).toHaveLength(2);

  server.advance(12 * MINUTE);
  expect(getForecasts(server).slice(2).map(getConditions)).toEqual([
    ['rain', 'storm', 'sunny'],
    ['storm', 'sunny'],
    ['sunny']
  ]);
});

test('keeps the time a step was planned for when it comes', async () => {
  const server = await startWithPlan();
  const [, rain, storm] = server.load(1, 'world').forecast;
  server.advance(11 * MINUTE);

  const [, , withRain, withStorm] = getForecasts(server);
  expect(withRain[0].startsAt).toBe(rain.startsAt);
  expect(Math.abs(withStorm[0].startsAt - storm.startsAt)).toBeLessThanOrEqual(10_000);
});

test('knows only the weather of now while the clock is frozen', async () => {
  const server = await startWithPlan();
  server.setWorld({ ...CLOCK, isFrozen: true });
  server.advance(MINUTE);
  server.setWorld(CLOCK);
  server.advance(5000);

  const [, before, frozen, after, ...others] = getForecasts(server);
  expect(getConditions(frozen)).toEqual(['sunny']);
  expect(getConditions(after)).toEqual(['sunny', 'rain', 'storm', 'sunny']);
  // The plan has waited meanwhile.
  expect(after[1].startsAt - before[1].startsAt).toBeCloseTo(MINUTE, -4);
  expect(others).toEqual([]);
});

test('knows only the weather of now when the plan has ended', async () => {
  const server = await startWithPlan();
  server.planWeather([]);
  server.advance(5000);

  expect(getConditions(getForecasts(server)[2])).toEqual(['sunny']);
});

test('takes the weather of now when the server gives no forecast', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.set('controlsWeather', false);
  server.setWorld({ ...CLOCK, weather: 'RAIN' });

  expect(getConditions(server.load(1, 'world').forecast)).toEqual(['rain']);
});

test('plans a storm with demo_weather, which the phones can warn of', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ ...CLOCK, weather: 'RAIN' });
  server.command('demo_weather');
  server.advance(5000);

  const { forecast } = server.load(1, 'world');
  expect(getConditions(forecast)).toEqual(['sunny', 'cloudy', 'storm', 'rain', 'sunny']);
  expect(getGaps(forecast)).toEqual([2, 11, 4, 4]);
  expect(server.printed.at(-1)).toBe(
    'It is sunny now. Clouds come in 2 minutes, a storm in 13, rain in 17 and the sun in 21.'
  );
});

test('ends the plan with demo_weather off and keeps the weather', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ ...CLOCK, weather: 'RAIN' });
  server.command('demo_weather');
  server.advance(3 * MINUTE);
  server.command('demo_weather off');
  server.advance(5000);

  expect(getConditions(server.load(1, 'world').forecast)).toEqual(['cloudy']);
  expect(server.printed.at(-1)).toBe(
    'The plan for the weather has ended. The weather stays as it is.'
  );
});

test('says that the plan waits while the clock is frozen', async () => {
  const server = await startServer();
  server.setWorld({ ...CLOCK, isFrozen: true, weather: 'CLEAR' });
  server.advance(5000);
  server.command('demo_weather');

  expect(server.printed.at(-1)).toContain('stands still');
});

test('says that nobody sees the plan if the server has no control of the weather', async () => {
  const server = await startServer();
  server.set('controlsWeather', false);
  server.setWorld({ ...CLOCK, weather: 'RAIN' });
  server.advance(5000);
  server.command('demo_weather');

  expect(server.printed.at(-1)).toContain('nobody sees it');
});

test('takes demo_weather only from the console, and nothing else than off', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ ...CLOCK, weather: 'RAIN' });
  const before = server.printed.length;
  server.command('demo_weather', 1);
  expect(server.printed).toHaveLength(before);
  server.command('demo_weather on');
  server.advance(5000);

  expect(server.printed.at(-1)).toBe('Usage: demo_weather [off]');
  expect(getConditions(server.load(1, 'world').forecast)).toEqual(['rain']);
});
