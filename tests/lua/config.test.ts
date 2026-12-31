import { expect, test } from 'vitest';
import { startServer } from './game.ts';

test('keeps to the limits of the App Store', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  const { catalogue } = server.load(1, 'config');

  expect(catalogue.length).toBeGreaterThan(0);
  for (const { tagline, about } of catalogue) {
    expect(tagline.length).toBeLessThanOrEqual(40);
    expect(about.length).toBeLessThanOrEqual(140);
  }
});

test('leads only to places that the city has', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  const places = server.load(1, 'world').places.map(({ id }) => id);
  const used = server
    .load(1, 'config')
    .sites.flatMap((site) => [site.placeId, ...site.pages.map(({ placeId }) => placeId)])
    .filter((id) => id !== undefined);

  expect(used.length).toBeGreaterThan(0);
  expect(places).toEqual(expect.arrayContaining(used));
});

test('gives a new phone its color, which is not a setting of all devices', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  const { defaultSettings, defaultDeviceSettings } = server.load(1, 'config');

  expect(defaultSettings).toEqual({ ringtone: 'Arcade' });
  expect(defaultDeviceSettings).toEqual({ phone: { color: 'yellow' } });
});

test('tells every phone when a service goes on duty', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');

  server.command('demo_duty mechanic on');
  server.command('demo_duty mechanic on');

  expect(server.pushed).toEqual([
    {
      domain: 'config',
      target: 'all',
      event: 'dutyChanged',
      data: { serviceId: 'mechanic', isOnDuty: true }
    }
  ]);
  const { services } = server.load(1, 'config');
  expect(services.find(({ id }) => id === 'mechanic')).toMatchObject({ isOnDuty: true });
});

test('says when there is no such service', async () => {
  const server = await startServer();

  server.command('demo_duty florist on');
  server.command('demo_duty police maybe');

  expect(server.printed.slice(-2)).toEqual([
    'There is no service "florist".',
    'Usage: demo_duty <service> <on|off>'
  ]);
  expect(server.pushed).toEqual([]);
});
