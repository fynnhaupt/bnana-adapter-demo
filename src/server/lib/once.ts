// The phone sends an action again, with the same `requestId`, if it got no answer. It must not happen twice.
//
// The demo keeps the answers in memory. A real adapter saves the `requestId` in the same transaction as the
// booking, so that it also holds after a restart.

import type { PhonePlayer } from '@bnana-phone/contracts';

const answers = new Map<string, unknown>();
const running = new Set<string>();

/** Runs an action once. The same request gets the answer of the first time, unless that one failed. */
export function answerOnce<Answer extends { ok: boolean }>(
  this: void,
  player: PhonePlayer,
  action: string,
  requestId: string,
  run: (this: void) => Answer
): Answer {
  // With the character, as a player could send the id of somebody else.
  const key = `${player.characterId}/${action}/${requestId}`;
  // The first try may still be waiting for something.
  while (running.has(key)) Wait(0);

  const known = answers.get(key);
  if (known !== undefined) return known as Answer;

  running.add(key);
  try {
    const answer = run();
    if (answer.ok) answers.set(key, answer);
    return answer;
  } finally {
    running.delete(key);
  }
}
