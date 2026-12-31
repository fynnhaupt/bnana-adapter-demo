import { expect, test } from 'vitest';
import { startServer } from './game.ts';

test('gives each account one character with a number', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.connect(2, 'Ben');

  expect(server.identify(1)).toEqual({
    characterId: 'demo:cta:ada',
    number: '555-1000',
    name: 'Ada',
    devices: ['phone', 'tablet']
  });
  expect(server.identify(2)).toMatchObject({ characterId: 'demo:cta:ben', number: '555-1001' });
});

test('gives every character all devices, as one without any can open nothing', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.connect(2, 'Ben');

  expect(server.identify(1)?.devices).toEqual(['phone', 'tablet']);
  expect(server.identify(2)?.devices).toEqual(['phone', 'tablet']);
});

test('knows an account again when it comes back as another player', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  const before = server.identify(1);
  server.disconnect(1);
  server.connect(7, 'Ada');

  expect(server.identify(7)).toEqual(before);
});

test('has no character for who is not on the server', async () => {
  const server = await startServer();

  expect(server.identify(9)).toBeUndefined();
});
