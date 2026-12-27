import { expect, test } from 'vitest';
import { startServer } from './game.ts';

// The times are those of the server, wherever it is. This one also sets its clocks forward in March.
process.env.TZ = 'America/New_York';

const CONVAR = 'bnana_phone_restart_times';
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const toDate = (at: unknown) => new Date(at as number).toISOString();

test('says nothing about a restart without the convar', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.skip(DAY);

  expect(server.load(1, 'world').restartsAt).toBeUndefined();
  expect(server.pushed).toEqual([]);
});

test('knows the next restart and tells the one after it once the time has passed', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  // The battery has news of its own.
  const getNews = () => server.pushed.filter(({ event }) => event === 'restartChanged');
  // The tests start on November 14 at 17:13:20 over there, which is five hours behind UTC.
  server.setConvar(CONVAR, '22:00, 6:00');
  const { restartsAt } = server.load(1, 'world');
  expect(toDate(restartsAt)).toBe('2023-11-15T03:00:00.000Z');
  const told = [{ target: 'all', event: 'restartChanged', data: { restartsAt } }];
  expect(getNews()).toMatchObject(told);

  server.skip(4 * HOUR);
  server.advance(6000);
  expect(getNews()).toMatchObject(told);

  server.skip(HOUR);
  server.advance(6000);
  expect(getNews()).toHaveLength(2);
  expect(getNews()[1].data.restartsAt).toBe(restartsAt! + 8 * HOUR);
  expect(server.load(1, 'world').restartsAt).toBe(restartsAt! + 8 * HOUR);
});

test('finds the only restart again tomorrow', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setConvar(CONVAR, '18:30');
  const { restartsAt } = server.load(1, 'world');
  expect(toDate(restartsAt)).toBe('2023-11-14T23:30:00.000Z');

  server.skip(2 * HOUR);
  expect(server.load(1, 'world').restartsAt).toBe(restartsAt! + DAY);
});

test('keeps the time of day when the clocks change', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.setConvar(CONVAR, '06:00');
  // To March 9, the evening before.
  server.skip(116 * DAY);

  expect(toDate(server.load(1, 'world').restartsAt)).toBe('2024-03-10T10:00:00.000Z');
});

test('follows the convar, and tells when there is no restart any more', async () => {
  const server = await startServer();
  server.setConvar(CONVAR, '06:00');
  server.advance(6000);
  server.setConvar(CONVAR, '');
  server.advance(6000);

  expect(server.pushed.map(({ event }) => event)).toEqual(['restartChanged', 'restartChanged']);
  expect(server.pushed[1].data.restartsAt).toBeUndefined();
});

test('leaves out what is no time, and complains once', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  const before = server.printed.length;
  server.setConvar(CONVAR, 'noon,24:00,06:00');
  server.advance(20_000);

  expect(toDate(server.load(1, 'world').restartsAt)).toBe('2023-11-15T11:00:00.000Z');
  expect(server.printed.slice(before)).toEqual([
    expect.stringContaining('"noon"'),
    expect.stringContaining('"24:00"')
  ]);
});
