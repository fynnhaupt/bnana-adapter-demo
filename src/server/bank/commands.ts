// Money that moves without the phone, as a framework would tell it.

import { getCharacterId } from '../identity';
import { onConsole, toCount } from '../lib/console';
import { tell } from '../lib/data';
import { addBill, book } from './accounts';

export function startCommands(this: void): void {
  onConsole('demo_bill', '<player id> <amount> [reason]', ([id, sum, ...reason]) => {
    const amount = toCount(sum);
    const characterId = getCharacterId(toCount(id) ?? 0);
    if (amount === undefined || characterId === undefined) return undefined;

    const bill = addBill(characterId, {
      number: '913',
      reason: reason.length > 0 ? reason.join(' ') : 'Oil change',
      amount,
      isFine: false
    });
    tell(characterId, 'bank', 'billReceived', { bill });
    return `Player ${id} got a bill of $${amount}.`;
  });

  onConsole('demo_paycheck', '<player id> <amount>', ([id, sum]) => {
    const amount = toCount(sum);
    const characterId = getCharacterId(toCount(id) ?? 0);
    if (amount === undefined || characterId === undefined) return undefined;

    const booking = book(characterId, { kind: 'paycheck', title: 'Paycheck', amount });
    tell(characterId, 'bank', 'booked', booking);
    return `Player ${id} got a paycheck of $${amount}.`;
  });
}
