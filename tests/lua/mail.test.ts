import { expect, test } from 'vitest';
import { startServer } from './game.ts';

test('sends a mail through the public export', async () => {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.command('demo_mail 1');

  expect(server.mails).toMatchObject([
    { characterId: 'demo:cta:ada', mail: { sender: 'Extra Hands' } }
  ]);
  expect(server.printed.at(-1)).toBe('Player 1 got a mail.');
});
