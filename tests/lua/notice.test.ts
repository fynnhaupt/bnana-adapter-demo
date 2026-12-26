import { expect, test } from 'vitest';
import { RESOURCE_NAME, startServer } from './game.ts';

test('says at the start that it is a demo and provides nothing yet', async () => {
  const server = await startServer();

  expect(server.printed).toEqual([
    `${RESOURCE_NAME}: This is a demo adapter, not for a server with players.`,
    `${RESOURCE_NAME}: It provides nothing yet, so the phone gets no data from it.`
  ]);
});
