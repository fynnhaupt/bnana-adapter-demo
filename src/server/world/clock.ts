import type { CityClock } from '@bnana-phone/contracts';
import { getNow } from '../lib/values';

/** A minute of the game takes two seconds. At another pace the phones are only put right again and again. */
const SPEED = 30;
const DAY = 1440; // minutes
/** So many minutes the clock may differ from what the phones expect, as `os.time` has only seconds. */
const TOLERANCE = 3;

let clock: CityClock | undefined;

/** Where the phones think that the clock is now. */
function getExpected(this: void, known: CityClock, at: number): number {
  return known.minuteOfDay + ((at - known.at) / 60_000) * known.speed;
}

/** The clock goes round, so 23:59 and 0:01 are two minutes apart. */
function getDifference(this: void, a: number, b: number): number {
  const difference = Math.abs(a - b) % DAY;
  return Math.min(difference, DAY - difference);
}

/** Left out while the server has no time of its own. */
export function getClock(this: void): CityClock | undefined {
  return clock;
}

/** Looks at the clock of the server. `true` if it isn't where the phones think it is. */
export function readClock(this: void): boolean {
  const [hour, minute, , isFrozen] = GetWorldTime();
  if (hour === undefined || minute === undefined) {
    clock = undefined;
    return false;
  }

  const at = getNow();
  const minuteOfDay = hour * 60 + minute;
  const speed = isFrozen === true ? 0 : SPEED;
  if (
    clock !== undefined &&
    clock.speed === speed &&
    getDifference(getExpected(clock, at), minuteOfDay) <= TOLERANCE
  ) {
    return false;
  }
  clock = { at, minuteOfDay, speed };
  return true;
}
