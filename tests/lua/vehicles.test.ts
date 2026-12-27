import { expect, test } from 'vitest';
import { startServer } from './game.ts';

const MONEY = 3200;
const FEE = 150;

async function startWithAda() {
  const server = await startServer();
  server.connect(1, 'Ada', { x: 100, y: 200, z: 10, heading: 0, bucket: 3 });
  return server;
}

type Server = Awaited<ReturnType<typeof startWithAda>>;

const bring = (server: Server, vehicleId: string, requestId?: string) =>
  server.begin(1, 'vehicles', 'bringHere', { vehicleId }, requestId);
const getMoney = (server: Server) => server.load(1, 'bank').balance;

test('brings a vehicle for its fee and tells the new balance', async () => {
  const server = await startWithAda();
  expect(server.load(1, 'vehicles').bringFee).toBe(FEE);
  const answer = bring(server, 'dirt-bike', 'bring-1')();

  expect(answer).toMatchObject({
    ok: true,
    data: {
      vehicle: { id: 'dirt-bike', state: 'outside', spot: { position: { x: 100, y: 205, z: 10 } } }
    }
  });
  expect(server.vehicles).toMatchObject([
    {
      model: 'sanchez',
      pos: { x: 100, y: 205, z: 10 },
      options: { plate: 'BNANA 2', color_primary: 0x2f7d4f, routing_bucket: 3 }
    }
  ]);
  expect(server.pushed).toMatchObject([
    {
      domain: 'bank',
      target: 1,
      event: 'booked',
      data: {
        balance: MONEY - FEE,
        activity: { kind: 'purchase', amount: -FEE, requestId: 'bring-1' }
      }
    }
  ]);
});

test('brings it once for the same request', async () => {
  const server = await startWithAda();
  const first = bring(server, 'dirt-bike', 'bring-1');
  const again = bring(server, 'dirt-bike', 'bring-1');

  expect(first()).toMatchObject({ ok: true });
  expect(again()).toEqual(first());
  expect(server.vehicles).toHaveLength(1);
  expect(getMoney(server)).toBe(MONEY - FEE);
});

test('brings it once if two requests want it at the same time', async () => {
  const server = await startWithAda();
  const first = bring(server, 'dirt-bike');
  const second = bring(server, 'dirt-bike');

  expect(first()).toMatchObject({ ok: true });
  expect(second()).toEqual({ ok: false, error: 'not-in-garage' });
  expect(server.vehicles).toHaveLength(1);
  expect(getMoney(server)).toBe(MONEY - FEE);
});

test('brings nothing that is impounded, outside or unknown', async () => {
  const server = await startWithAda();
  bring(server, 'dirt-bike')();

  for (const id of ['off-roader', 'dirt-bike', 'spaceship']) {
    expect(bring(server, id)()).toEqual({ ok: false, error: 'not-in-garage' });
  }
  expect(getMoney(server)).toBe(MONEY - FEE);
});

test('takes no fee if the server refuses the vehicle', async () => {
  const server = await startWithAda();
  server.set('vehicleTakes', -1);

  expect(bring(server, 'dirt-bike')()).toEqual({ ok: false, error: 'no-room' });
  expect(server.vehicles).toEqual([]);
  expect(getMoney(server)).toBe(MONEY);

  // It can be tried again.
  server.set('vehicleTakes', 0);
  expect(bring(server, 'dirt-bike')()).toMatchObject({ ok: true });
});

test('takes no fee without free room near the player', async () => {
  const server = await startWithAda();
  for (const room of ['none', 'far', 'silent'] as const) {
    server.set('room', room);
    expect(bring(server, 'dirt-bike')()).toEqual({ ok: false, error: 'no-room' });
  }
  expect(server.vehicles).toEqual([]);
  expect(getMoney(server)).toBe(MONEY);

  server.set('room', 'free');
  expect(bring(server, 'dirt-bike')()).toMatchObject({ ok: true });
});

test('takes no fee if it is not known where the player is', async () => {
  const server = await startWithAda();
  server.setPosition(1, undefined);

  expect(bring(server, 'dirt-bike')()).toEqual({ ok: false, error: 'no-room' });
  expect(getMoney(server)).toBe(MONEY);
});

test('brings nothing without enough money, also if it is spent meanwhile', async () => {
  const server = await startWithAda();
  server.connect(2, 'Ben');
  const { number } = server.identify(2)!;
  server.set('vehicleTakes', 400);
  const answer = bring(server, 'dirt-bike');
  server.advance(80);
  server.begin(1, 'bank', 'sendMoney', { number, amount: MONEY - FEE + 1 })();

  expect(answer()).toEqual({ ok: false, error: 'not-enough-money' });
  expect(server.vehicles).toEqual([]);
  expect(bring(server, 'dirt-bike')()).toEqual({ ok: false, error: 'not-enough-money' });
  expect(server.load(1, 'vehicles').vehicles.map(({ state }) => state)).not.toContain('outside');
});

test('knows which vehicle is driven, and where it was left', async () => {
  const server = await startWithAda();
  bring(server, 'dirt-bike')();
  const [{ netId }] = server.vehicles;
  const before = server.pushed.length;

  server.sitIn(1, netId, 1);
  server.advance(2000);
  expect(server.pushed).toHaveLength(before);

  server.sitIn(1, netId);
  server.advance(2000);
  expect(server.load(1, 'vehicles')).toMatchObject({
    drivingId: 'dirt-bike',
    vehicles: [{ id: 'dirt-bike' }, {}, {}]
  });

  server.moveVehicle(netId, 500, 600, 7);
  server.sitIn(1);
  server.advance(2000);
  expect(server.pushed.slice(before)).toMatchObject([
    { event: 'drivingChanged', data: { vehicleId: 'dirt-bike' } },
    {
      event: 'vehicleChanged',
      data: { vehicle: { id: 'dirt-bike', spot: { position: { x: 500, y: 600, z: 7 } } } }
    },
    { event: 'drivingChanged' }
  ]);
  expect(server.load(1, 'vehicles').drivingId).toBeUndefined();
});

test('parks what is outside, so that it can be brought again', async () => {
  const server = await startWithAda();
  bring(server, 'dirt-bike')();
  server.command('demo_park 1');

  expect(server.vehicles).toEqual([]);
  expect(server.pushed.at(-1)).toMatchObject({
    event: 'vehicleChanged',
    data: { vehicle: { id: 'dirt-bike', state: 'garage' } }
  });
  expect(bring(server, 'dirt-bike')()).toMatchObject({ ok: true });
});

test('puts a vehicle that vanished back into the garage, also while it is driven', async () => {
  const server = await startWithAda();
  bring(server, 'dirt-bike')();
  const [{ netId }] = server.vehicles;
  server.sitIn(1, netId);
  server.advance(2000);
  const before = server.pushed.length;

  server.removeVehicle(netId);
  server.sitIn(1);
  server.advance(4000);
  expect(server.pushed.slice(before)).toMatchObject([
    { event: 'vehicleChanged', data: { vehicle: { id: 'dirt-bike', state: 'garage' } } },
    { event: 'drivingChanged' }
  ]);
  expect(bring(server, 'dirt-bike')()).toMatchObject({ ok: true });
});

test('does not take a vehicle for gone that is still being made', async () => {
  const server = await startWithAda();
  // So that the check comes while the server is at it.
  server.set('vehicleTakes', 800);
  server.advance(1600);
  const answer = bring(server, 'dirt-bike');
  server.advance(3000);

  expect(answer()).toMatchObject({ ok: true, data: { vehicle: { state: 'outside' } } });
  expect(server.pushed.map(({ event }) => event)).toEqual(['booked']);
  expect(server.vehicles).toHaveLength(1);
});

const payImpound = (server: Server, vehicleId: string, requestId?: string) =>
  server.begin(1, 'vehicles', 'payImpound', { vehicleId }, requestId);

const IMPOUND_FEE = 300;
/** Until the impounded vehicle can be picked up. */
const READY_IN = 5 * 60_000;

test('releases an impounded vehicle into the garage for its fee', async () => {
  const server = await startWithAda();
  expect(server.load(1, 'vehicles').canPayImpound).toBe(true);
  server.skip(READY_IN);
  const answer = payImpound(server, 'off-roader', 'impound-1')();

  expect(answer).toMatchObject({
    ok: true,
    data: { vehicle: { id: 'off-roader', state: 'garage', spot: { name: 'Harbor lot' } } }
  });
  expect(answer.ok && answer.data.vehicle.impound).toBeUndefined();
  expect(server.pushed).toMatchObject([
    {
      domain: 'bank',
      target: 1,
      event: 'booked',
      data: {
        balance: MONEY - IMPOUND_FEE,
        activity: { kind: 'purchase', amount: -IMPOUND_FEE, requestId: 'impound-1' }
      }
    }
  ]);
  expect(bring(server, 'off-roader')()).toMatchObject({ ok: true });
});

test('takes the fee of the impound lot once for the same request', async () => {
  const server = await startWithAda();
  server.load(1, 'vehicles');
  server.skip(READY_IN);
  const first = payImpound(server, 'off-roader', 'impound-1')();

  expect(payImpound(server, 'off-roader', 'impound-1')()).toEqual(first);
  expect(payImpound(server, 'off-roader', 'impound-2')()).toEqual({
    ok: false,
    error: 'not-impounded'
  });
  expect(getMoney(server)).toBe(MONEY - IMPOUND_FEE);
});

test('releases nothing before it is ready, without the money, or that is not impounded', async () => {
  const server = await startWithAda();
  expect(payImpound(server, 'off-roader')()).toEqual({ ok: false, error: 'not-ready' });
  server.skip(READY_IN);
  for (const id of ['dirt-bike', 'spaceship']) {
    expect(payImpound(server, id)()).toEqual({ ok: false, error: 'not-impounded' });
  }
  expect(getMoney(server)).toBe(MONEY);

  server.connect(2, 'Ben');
  const { number } = server.identify(2)!;
  const amount = MONEY - IMPOUND_FEE + 1;
  server.begin(1, 'bank', 'sendMoney', { number, amount })();
  expect(payImpound(server, 'off-roader')()).toEqual({ ok: false, error: 'not-enough-money' });
  expect(getMoney(server)).toBe(IMPOUND_FEE - 1);
  expect(server.load(1, 'vehicles').vehicles).toMatchObject([
    {},
    {},
    { id: 'off-roader', state: 'impounded', impound: { fee: IMPOUND_FEE } }
  ]);
});
