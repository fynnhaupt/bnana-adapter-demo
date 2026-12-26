import { expect, test } from 'vitest';
import { startServer, toList } from './game.ts';

test('has places without a clock and weather while the server has none', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.advance(6000);
  const world = server.load(1, 'world');

  expect(world.places.length).toBeGreaterThan(0);
  expect(world.clock).toBeUndefined();
  expect(toList(world.forecast)).toEqual([]);
  expect(server.pushed).toEqual([]);
});

test('follows the clock of the server', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ hour: 14, minute: 30, weather: 'CLEAR' });

  expect(server.load(1, 'world').clock).toMatchObject({ minuteOfDay: 870, speed: 30 });
});

test('tells the phones about the clock only when it jumps', async () => {
  const server = await startServer();
  server.setWorld({ hour: 23, minute: 57 });
  server.advance(5000);
  const before = server.pushed.length;

  // Five seconds are two and a half minutes of the game, so this is just past midnight.
  server.setWorld({ hour: 0, minute: 0 });
  server.advance(5000);
  server.setWorld({ hour: 0, minute: 3 });
  server.advance(5000);
  expect(server.pushed).toHaveLength(before);

  server.setWorld({ hour: 12, minute: 0 });
  server.advance(5000);
  server.setWorld({ hour: 12, minute: 0, isFrozen: true });
  server.advance(5000);
  expect(server.pushed.slice(before)).toMatchObject([
    { target: 'all', event: 'clockChanged', data: { clock: { minuteOfDay: 720, speed: 30 } } },
    { target: 'all', event: 'clockChanged', data: { clock: { minuteOfDay: 720, speed: 0 } } }
  ]);
});

test('tells the phones when the weather changes', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ weather: 'CLEAR' });
  server.advance(5000);
  // For the phone that is the same.
  server.setWorld({ weather: 'EXTRASUNNY' });
  server.advance(5000);
  server.setWorld({ weather: 'AM_THUNDERSTORM_SU' });
  server.advance(5000);

  expect(server.pushed).toMatchObject([
    { event: 'forecastChanged', data: { forecast: [{ condition: 'sunny' }] } },
    { event: 'forecastChanged', data: { forecast: [{ condition: 'storm' }] } }
  ]);
  expect(server.load(1, 'world').forecast).toMatchObject([{ condition: 'storm' }]);
});

test.each([
  ['AM_HEAVYRAIN_W', 'rain'],
  ['AM_PATCHYMIST_SP', 'fog'],
  ['SNOW', 'cloudy'],
  ['CLOUDS', 'partly-cloudy']
])('shows %s as %s', async (weather, condition) => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ weather });

  expect(server.load(1, 'world').forecast).toMatchObject([{ condition }]);
});

test('knows no weather by a name it has never heard of', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setWorld({ weather: 'FROGS' });

  expect(toList(server.load(1, 'world').forecast)).toEqual([]);
});
