import { expect, test } from 'vitest';
import { startServer } from './game.ts';

const MINUTE = 60_000;
const OCEAN_BEACH = { x: 1638, y: 35 };

async function startWithAda() {
  const server = await startServer();
  server.connect(1, 'Ada', OCEAN_BEACH);
  // So that the threads have started, and the minutes count from here.
  server.advance(40);
  return server;
}

type Server = Awaited<ReturnType<typeof startWithAda>>;

function pass(server: Server, minutes: number) {
  for (let minute = 0; minute < minutes; minute += 1) server.skip(MINUTE);
}

const getDevice = (server: Server, id = 1) => server.load(id, 'world').device;

test('has the battery and signal of the player who asks', async () => {
  const server = await startWithAda();
  server.connect(2, 'Ben', { x: 9000, y: -9000 });
  server.command('demo_phone 1 40 2');

  expect(getDevice(server)).toEqual({ battery: 40, isCharging: false, signal: 2 });
  expect(getDevice(server, 2)).toEqual({ battery: 90, isCharging: false, signal: 1 });
});

test('uses the battery slowly and only tells its player about steps', async () => {
  const server = await startWithAda();
  server.connect(2, 'Ben', OCEAN_BEACH);
  getDevice(server);
  pass(server, 1);
  // From 90 to 89.5, which is the next step.
  expect(server.pushed).toEqual([
    {
      domain: 'world',
      target: 1,
      event: 'deviceChanged',
      data: { device: { battery: 89, isCharging: false, signal: 4 } }
    }
  ]);

  pass(server, 9);
  expect(server.pushed).toHaveLength(1);
  pass(server, 1);
  expect(server.pushed).toHaveLength(2);
  expect(getDevice(server)).toMatchObject({ battery: 84 });

  pass(server, 300);
  expect(getDevice(server)).toMatchObject({ battery: 1 });
});

test('charges in a vehicle, but not with its engine off', async () => {
  const server = await startWithAda();
  server.command('demo_phone 1 50 4');
  const before = server.pushed.length;
  server.sitIn(1, 7, 1);
  pass(server, 1);
  expect(server.pushed.slice(before)).toMatchObject([
    { event: 'deviceChanged', data: { device: { battery: 52, isCharging: true } } }
  ]);
  pass(server, 60);
  expect(getDevice(server)).toMatchObject({ battery: 100, isCharging: true });

  server.set('stoppedVehicle', 7);
  pass(server, 2);
  expect(getDevice(server)).toMatchObject({ battery: 99, isCharging: false });
});

test('has a worse signal far away from the places of the city', async () => {
  const server = await startWithAda();
  const signals = [OCEAN_BEACH.x, 3300, 4500, 9000].map((x) => {
    server.setPosition(1, x);
    return getDevice(server)?.signal;
  });
  expect(signals).toEqual([4, 3, 2, 1]);

  server.setPosition(1, OCEAN_BEACH.x);
  pass(server, 1);
  expect(server.pushed.at(-1)).toMatchObject({
    target: 1,
    event: 'deviceChanged',
    data: { device: { signal: 4 } }
  });

  server.setPosition(1, undefined);
  expect(getDevice(server)?.signal).toBeUndefined();
});

test('keeps the battery of a character who leaves', async () => {
  const server = await startWithAda();
  server.command('demo_phone 1 30 4');
  server.disconnect(1);
  pass(server, 60);
  server.connect(5, 'Ada', OCEAN_BEACH);

  expect(getDevice(server, 5)).toMatchObject({ battery: 30 });
});

test('changes both from the console, also to 0', async () => {
  const server = await startWithAda();
  server.command('demo_phone 1 0 0');

  expect(server.pushed).toMatchObject([
    { target: 1, event: 'deviceChanged', data: { device: { battery: 0, signal: 0 } } }
  ]);
  expect(server.printed.at(-1)).toBe('The phone of player 1 has 0 percent and a signal of 0.');

  for (const line of [
    'demo_phone',
    'demo_phone 1 101 2',
    'demo_phone 1 50 5',
    'demo_phone 9 50 2'
  ]) {
    server.command(line);
    expect(server.printed.at(-1)).toContain('Usage: demo_phone');
  }
  server.command('demo_phone 1 50 2', 1);
  expect(server.pushed).toHaveLength(1);
});
