import { expect, test } from 'vitest';
import { RESOURCE_NAME, startServer } from './game.ts';

test('says at the start what it is', async () => {
  const server = await startServer();

  expect(server.printed).toEqual([
    `${RESOURCE_NAME}: This is a demo adapter, not for a server with players.`,
    `${RESOURCE_NAME}: Money and vehicles are made up, and start anew with each restart of it.`
  ]);
});
