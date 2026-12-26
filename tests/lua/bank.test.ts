import { expect, test } from 'vitest';
import { startServer, toList } from './game.ts';

const START = 3200;

/** Ada is player 1 with 555-1000, Ben player 2 with 555-1001. */
async function startWithTwo() {
  const server = await startServer();
  server.connect(1, 'Ada');
  server.connect(2, 'Ben');
  server.identify(1);
  server.identify(2);
  return server;
}

test('books both sides of a payment and tells the receiver', async () => {
  const server = await startWithTwo();
  const payment = { number: '5551001', amount: 200, note: 'Tacos' };
  const answer = server.begin(1, 'bank', 'sendMoney', payment, 'pay-1')();

  expect(answer).toMatchObject({
    ok: true,
    data: {
      balance: START - 200,
      activity: { kind: 'transfer', amount: -200, note: 'Tacos', requestId: 'pay-1' }
    }
  });
  expect(server.pushed).toMatchObject([
    {
      domain: 'bank',
      target: 2,
      event: 'booked',
      data: { balance: START + 200, activity: { number: '555-1000', amount: 200, note: 'Tacos' } }
    }
  ]);
  expect(server.load(1, 'bank')).toMatchObject({ balance: START - 200 });
  expect(server.load(2, 'bank')).toMatchObject({
    balance: START + 200,
    activity: [{ amount: 200 }, {}, {}]
  });
});

test('gives a request that comes again the first answer', async () => {
  const server = await startWithTwo();
  const payment = { number: '555-1001', amount: 200 };
  const first = server.begin(1, 'bank', 'sendMoney', payment, 'pay-1')();
  server.command('demo_paycheck 1 10');
  const again = server.begin(1, 'bank', 'sendMoney', payment, 'pay-1')();

  expect(again).toEqual(first);
  expect(server.load(1, 'bank').balance).toBe(START - 200 + 10);
  expect(server.load(2, 'bank').balance).toBe(START + 200);
});

test('books once if a request comes again before the first is done', async () => {
  const server = await startWithTwo();
  server.set('findNumberTakes', 200);
  const payment = { number: '555-1001', amount: 200 };
  const first = server.begin(1, 'bank', 'sendMoney', payment, 'pay-1');
  server.advance(80);
  const again = server.begin(1, 'bank', 'sendMoney', payment, 'pay-1');

  expect(first()).toMatchObject({ ok: true });
  expect(again()).toEqual(first());
  expect(server.load(1, 'bank').balance).toBe(START - 200);
});

test('does not mix up the requests of two characters', async () => {
  const server = await startWithTwo();
  server.begin(1, 'bank', 'sendMoney', { number: '555-1001', amount: 200 }, 'same')();
  const answer = server.begin(2, 'bank', 'sendMoney', { number: '555-1000', amount: 5 }, 'same')();

  expect(answer).toMatchObject({ data: { balance: START + 200 - 5 } });
});

test('never lets two payments at once spend the same money', async () => {
  const server = await startWithTwo();
  server.set('findNumberTakes', 200);
  const payment = { number: '555-1001', amount: 2000 };
  const answers = [
    server.begin(1, 'bank', 'sendMoney', payment),
    server.begin(1, 'bank', 'sendMoney', payment)
  ].map((answer) => answer());

  expect(answers).toMatchObject([{ ok: true }, { ok: false, error: 'not-enough-money' }]);
  expect(server.load(1, 'bank').balance).toBe(START - 2000);
});

test('sends no money to nobody, to oneself or without enough of it', async () => {
  const server = await startWithTwo();
  const send = (number: string, amount: number) =>
    server.begin(1, 'bank', 'sendMoney', { number, amount })();

  expect(send('555-9999', 1)).toEqual({ ok: false, error: 'unknown-number' });
  expect(send('555-1000', 1)).toEqual({ ok: false, error: 'unknown-number' });
  expect(send('555-1001', START + 1)).toEqual({ ok: false, error: 'not-enough-money' });
  expect(() => send('555-1001', -50)).toThrow('no amount to send');
  expect(server.load(2, 'bank').balance).toBe(START);
});

test('sends money to who is not on the server', async () => {
  const server = await startWithTwo();
  server.disconnect(2);

  const answer = server.begin(1, 'bank', 'sendMoney', { number: '555-1001', amount: 200 })();
  expect(answer).toMatchObject({ ok: true });
  expect(server.pushed).toEqual([]);

  server.connect(5, 'Ben');
  expect(server.load(5, 'bank').balance).toBe(START + 200);
});

test('answers for a payment even if the news of it get lost', async () => {
  const server = await startWithTwo();
  server.set('pushFails', true);

  const answer = server.begin(1, 'bank', 'sendMoney', { number: '555-1001', amount: 200 })();
  expect(answer).toMatchObject({ ok: true });
  expect(server.printed.at(-1)).toContain('the phone is broken');
});

test('pays a bill once', async () => {
  const server = await startWithTwo();
  const { bills } = server.load(1, 'bank');
  const [{ id: billId, amount, reason }] = bills;
  const first = server.begin(1, 'bank', 'payBill', { billId }, 'bill-1')();

  expect(first).toMatchObject({
    ok: true,
    data: {
      balance: START - amount,
      activity: { kind: 'bill', title: 'Bill', note: reason, amount: -amount }
    }
  });
  expect(server.begin(1, 'bank', 'payBill', { billId }, 'bill-1')()).toEqual(first);
  expect(server.begin(1, 'bank', 'payBill', { billId }, 'bill-2')()).toEqual({
    ok: false,
    error: 'bill-gone'
  });
  expect(server.load(1, 'bank').bills).toHaveLength(bills.length - 1);
});

test('keeps a bill that the money is not enough for', async () => {
  const server = await startWithTwo();
  server.command('demo_bill 1 5000 A new boat');
  const [bill] = server.load(1, 'bank').bills;

  expect(bill).toMatchObject({ reason: 'A new boat', amount: 5000 });
  expect(server.begin(1, 'bank', 'payBill', { billId: bill.id })()).toEqual({
    ok: false,
    error: 'not-enough-money'
  });
  expect(server.load(1, 'bank').bills[0]).toEqual(bill);
});

test('refuses a bill, but no fine and none of somebody else', async () => {
  const server = await startWithTwo();
  const { bills } = server.load(1, 'bank');
  const refuse = (id: number, isFine: boolean) =>
    server.begin(id, 'bank', 'refuseBill', {
      billId: bills.find((bill) => bill.isFine === isFine)!.id
    })();

  expect(refuse(2, false)).toEqual({ ok: false, error: 'bill-gone' });
  expect(refuse(1, true)).toEqual({ ok: false, error: 'is-fine' });
  expect(refuse(1, false)).toMatchObject({ ok: true });
  expect(server.load(1, 'bank').bills).toMatchObject([{ isFine: true }]);
});

test('hands out long activity in pages', async () => {
  const server = await startWithTwo();
  for (let amount = 1; amount <= 100; amount += 1) server.command(`demo_paycheck 1 ${amount}`);
  const amounts = (activity: { amount: number }[]) => activity.map(({ amount }) => amount);
  const more = (before: string) => server.begin(1, 'bank', 'loadActivity', { before })();

  const start = server.load(1, 'bank');
  expect(start.hasMore).toBe(true);
  expect(amounts(start.activity)).toEqual(Array.from({ length: 50 }, (_, index) => 100 - index));

  const second = more(start.activity[49].id);
  if (!second.ok) throw new Error('No second page');
  expect(second.data.hasMore).toBe(true);
  expect(amounts(second.data.activity)).toEqual(
    Array.from({ length: 50 }, (_, index) => 50 - index)
  );

  const last = more(second.data.activity[49].id);
  if (!last.ok) throw new Error('No last page');
  expect(last.data.hasMore).toBe(false);
  expect(last.data.activity).toHaveLength(2);

  const unknown = more('gone');
  if (!unknown.ok) throw new Error('No answer');
  expect(toList(unknown.data.activity)).toEqual([]);
});

test('tells a player about a bill and a paycheck', async () => {
  const server = await startWithTwo();
  server.command('demo_bill 2 40');
  server.command('demo_paycheck 2 90');

  expect(server.pushed).toMatchObject([
    { target: 2, event: 'billReceived', data: { bill: { amount: 40, isFine: false } } },
    { target: 2, event: 'booked', data: { balance: START + 90, activity: { kind: 'paycheck' } } }
  ]);
});

test('takes commands only from the console, and only sensible ones', async () => {
  const server = await startWithTwo();
  const before = server.printed.length;
  server.command('demo_paycheck 1 1000000', 1);
  expect(server.printed).toHaveLength(before);

  server.command('demo_paycheck 1 -5');
  server.command('demo_paycheck 9 5');
  expect(server.printed.slice(before)).toEqual([
    'Usage: demo_paycheck <player id> <amount>',
    'Usage: demo_paycheck <player id> <amount>'
  ]);
  expect(server.load(1, 'bank').balance).toBe(START);
});

test('remembers a request for some minutes, but not forever', async () => {
  const server = await startWithTwo();
  const pay = () =>
    server.begin(1, 'bank', 'sendMoney', { number: '555-1001', amount: 200 }, 'pay-1')();
  const first = pay();

  server.skip(9 * 60_000);
  expect(pay()).toEqual(first);
  server.skip(2 * 60_000);
  expect(pay()).toMatchObject({ ok: true, data: { balance: START - 400 } });
});

test('keeps the newest 300 entries', async () => {
  const server = await startWithTwo();
  for (let amount = 1; amount <= 310; amount += 1) server.command(`demo_paycheck 1 ${amount}`);

  const all = [...server.load(1, 'bank').activity];
  let hasMore = true;
  while (hasMore) {
    const answer = server.begin(1, 'bank', 'loadActivity', { before: all.at(-1)!.id })();
    if (!answer.ok) throw new Error('No page');
    all.push(...toList<(typeof all)[number]>(answer.data.activity));
    hasMore = answer.data.hasMore;
  }
  expect(all.map(({ amount }) => amount)).toEqual(
    Array.from({ length: 300 }, (_, index) => 310 - index)
  );
});

test('takes amounts up to 999,999,999', async () => {
  const server = await startWithTwo();
  server.command('demo_paycheck 1 1000000000');
  server.command('demo_paycheck 1 1e400');
  server.command('demo_bill 1 1000000000');
  expect(server.pushed).toEqual([]);

  server.command('demo_paycheck 1 999999999');
  expect(server.load(1, 'bank').balance).toBe(START + 999_999_999);
});
