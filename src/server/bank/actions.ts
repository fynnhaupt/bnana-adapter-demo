// What a player can do in Bank. What the phone has checked before counts for nothing here.

import type { ActionHandler, BankDomain } from '@bnana-phone/contracts';
import { getData, tell } from '../lib/data';
import { answerOnce } from '../lib/once';
import { book, findBill, getAccount, getActivity, removeBill } from './accounts';

type Handler<Name extends keyof BankDomain['actions']> = ActionHandler<BankDomain['actions'][Name]>;

export const loadActivity: Handler<'loadActivity'> = ({ characterId }, { before }) => ({
  ok: true,
  data: getActivity(characterId, before)
});

export const sendMoney: Handler<'sendMoney'> = (player, { number, amount, note }, requestId) =>
  answerOnce(player, 'sendMoney', requestId, () => {
    // The phone lets neither through. But less than nothing would take money from the other one.
    if (amount < 1 || amount % 1 !== 0) error(`${amount} is no amount to send`);

    const receiver = getData().findNumber(number);
    if (receiver === undefined || receiver.characterId === player.characterId) {
      return { ok: false, error: 'unknown-number' };
    }

    // Nothing waits between the check of the balance and the two bookings. A framework that saves them
    // in a database does all three in one transaction.
    if (getAccount(player.characterId).balance < amount) {
      return { ok: false, error: 'not-enough-money' };
    }
    const entry = { kind: 'transfer', title: 'Payment', note } as const;
    const sent = book(player.characterId, { ...entry, number, amount: -amount, requestId });
    const received = book(receiver.characterId, { ...entry, number: player.number, amount });

    tell(receiver.characterId, 'bank', 'booked', received);
    return { ok: true, data: sent };
  });

export const payBill: Handler<'payBill'> = (player, { billId }, requestId) =>
  answerOnce(player, 'payBill', requestId, () => {
    const { characterId } = player;
    const bill = findBill(characterId, billId);
    if (bill === undefined) return { ok: false, error: 'bill-gone' };
    if (getAccount(characterId).balance < bill.amount) {
      return { ok: false, error: 'not-enough-money' };
    }

    removeBill(characterId, billId);
    const { number, reason, amount } = bill;
    return {
      ok: true,
      data: book(characterId, {
        kind: 'bill',
        number,
        title: 'Bill',
        note: reason,
        amount: -amount,
        requestId
      })
    };
  });

export const refuseBill: Handler<'refuseBill'> = (player, { billId }, requestId) =>
  answerOnce(player, 'refuseBill', requestId, () => {
    const bill = findBill(player.characterId, billId);
    if (bill === undefined) return { ok: false, error: 'bill-gone' };
    if (bill.isFine) return { ok: false, error: 'is-fine' };
    removeBill(player.characterId, billId);
    return { ok: true, data: {} };
  });
