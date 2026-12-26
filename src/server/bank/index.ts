// Money and bills. With a framework, `accounts.ts` is what you replace: ask it for the balance, and let it
// book.

import type { Provider } from '@bnana-phone/contracts';
import { getData, onDataStart, tell } from '../lib/data';
import { book, getAccount, getActivity } from './accounts';
import { loadActivity, payBill, refuseBill, sendMoney } from './actions';
import { startCommands } from './commands';

const bank: Provider<'bank'> = {
  contract: 1,
  load: ({ characterId }) => {
    const { balance, bills } = getAccount(characterId);
    return { balance, bills, ...getActivity(characterId) };
  },
  actions: { loadActivity, sendMoney, payBill, refuseBill }
};

/** Whether a character could pay that much right now. */
export function canPay(this: void, characterId: string, amount: number): boolean {
  return getAccount(characterId).balance >= amount;
}

/** Takes money for something of another feature, and tells the phone. `false` if it isn't enough. */
export function pay(
  this: void,
  characterId: string,
  amount: number,
  title: string,
  requestId: string
): boolean {
  if (!canPay(characterId, amount)) return false;
  const booking = book(characterId, { kind: 'purchase', title, amount: -amount, requestId });
  tell(characterId, 'bank', 'booked', booking);
  return true;
}

export function startBank(this: void): void {
  onDataStart(() => {
    getData().provide('bank', bank);
  });
  startCommands();
}
