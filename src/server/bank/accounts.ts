// The accounts, only in memory: they start anew with the resource. A framework saves them instead.

import type { BankActivity, Bill } from '@bnana-phone/contracts';
import { createId, getNow, hoursAgo } from '../lib/values';

interface Account {
  balance: number;
  /** The open ones, the newest first. */
  bills: Bill[];
  /** The newest first. */
  activity: BankActivity[];
}

/** What the phone gets of a booking. */
interface Booking {
  balance: number;
  activity: BankActivity;
}

/** So many entries go to the phone at once. */
const PAGE = 50;
/** What is older is forgotten, as all of this is in memory. */
const MAX_ACTIVITY = 300;

const accounts = new Map<string, Account>();

function openAccount(this: void): Account {
  return {
    balance: 3200,
    bills: [
      {
        id: createId(),
        number: '913',
        reason: 'New brakes',
        amount: 280,
        issuedAt: hoursAgo(3),
        isFine: false
      },
      {
        id: createId(),
        number: '911',
        reason: 'Parked across two spaces',
        amount: 75,
        issuedAt: hoursAgo(26),
        isFine: true
      }
    ],
    activity: [
      { id: createId(), kind: 'paycheck', title: 'Paycheck', amount: 220, at: hoursAgo(2) },
      { id: createId(), kind: 'atm', title: 'ATM', amount: -100, at: hoursAgo(20) }
    ]
  };
}

/** Everybody has one, also who isn't on the server. */
export function getAccount(this: void, characterId: string): Account {
  let account = accounts.get(characterId);
  if (account === undefined) {
    account = openAccount();
    accounts.set(characterId, account);
  }
  return account;
}

/** The newest entries, or those older than the one with the id `before`. */
export function getActivity(
  this: void,
  characterId: string,
  before?: string
): { activity: BankActivity[]; hasMore: boolean } {
  const { activity } = getAccount(characterId);
  let start = 0;
  if (before !== undefined) {
    const index = activity.findIndex(({ id }) => id === before);
    start = index === -1 ? activity.length : index + 1;
  }
  const end = start + PAGE;
  return { activity: activity.slice(start, end), hasMore: activity.length > end };
}

/** Changes the balance by `amount`, which is negative when money goes out. Check first if there is enough. */
export function book(
  this: void,
  characterId: string,
  entry: Omit<BankActivity, 'id' | 'at'>
): Booking {
  const account = getAccount(characterId);
  const activity: BankActivity = { ...entry, id: createId(), at: getNow() };
  account.balance += entry.amount;
  account.activity.unshift(activity);
  if (account.activity.length > MAX_ACTIVITY) account.activity.pop();
  return { balance: account.balance, activity };
}

export function addBill(
  this: void,
  characterId: string,
  fields: Omit<Bill, 'id' | 'issuedAt'>
): Bill {
  const bill: Bill = { ...fields, id: createId(), issuedAt: getNow() };
  getAccount(characterId).bills.unshift(bill);
  return bill;
}

export function findBill(this: void, characterId: string, billId: string): Bill | undefined {
  return getAccount(characterId).bills.find(({ id }) => id === billId);
}

export function removeBill(this: void, characterId: string, billId: string): void {
  const account = getAccount(characterId);
  account.bills = account.bills.filter(({ id }) => id !== billId);
}
