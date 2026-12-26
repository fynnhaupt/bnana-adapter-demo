import { expect, test } from 'vitest';
import { startServer } from './game.ts';

const ALL = ['bank', 'config', 'identity', 'vehicles', 'world'];

test('provides all its domains at the start', async () => {
  const server = await startServer();

  expect(server.providers).toEqual(ALL);
});

test('registers again when the data resource restarts, and only then', async () => {
  const server = await startServer();

  server.stopData();
  server.startResource('another-resource');
  expect(server.providers).toEqual([]);

  server.startResource();
  expect(server.providers).toEqual(ALL);
});

test('goes on while the data resource is gone', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.stopData();
  const before = server.printed.length;

  server.setWorld({ hour: 8, minute: 0, weather: 'RAIN' });
  server.advance(10_000);
  server.command('demo_paycheck 1 50');
  // No complaint every few seconds.
  expect(server.printed.slice(before)).toEqual(['Player 1 got a paycheck of $50.']);
  server.startResource();

  expect(server.load(1, 'bank').balance).toBe(3250);
  expect(server.load(1, 'world').forecast).toMatchObject([{ condition: 'rain' }]);
});
