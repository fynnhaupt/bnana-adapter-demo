// When the city restarts next. AmericasM doesn't tell scripts, so the server owner writes the times of day
// into a convar, such as `set bnana_phone_restart_times "06:00,18:00"`, in the time zone of the server. It
// is only for the phones: nothing restarts because of it.

const CONVAR = 'bnana_phone_restart_times';

interface TimeOfDay {
  hour: number;
  minute: number;
}

let known: string | undefined;
let times: TimeOfDay[] = [];
let restartsAt: number | undefined;

function toTimeOfDay(this: void, text: string): TimeOfDay | undefined {
  const [hours, minutes] = string.match(text, '^%s*(%d%d?):(%d%d)%s*$');
  const hour = tonumber(hours);
  const minute = tonumber(minutes);
  if (hour === undefined || minute === undefined || hour > 23 || minute > 59) return undefined;
  return { hour, minute };
}

/** The convar can change while the server runs. */
function readTimes(this: void): void {
  const value = GetConvar(CONVAR, '');
  if (value === known) return;
  known = value;
  times = [];
  if (value.trim() === '') return;
  for (const text of value.split(',')) {
    const time = toTimeOfDay(text);
    if (time === undefined) {
      print(`${GetCurrentResourceName()}: "${text}" in ${CONVAR} is no time such as 06:00.`);
    } else {
      times.push(time);
    }
  }
}

/** The first of the times that is still to come, today or tomorrow. */
function findNext(this: void): number | undefined {
  const now = os.time();
  const { year, month, day } = os.date('*t', now);
  let next: number | undefined;
  for (const { hour, minute } of times) {
    for (const date of [day, day + 1]) {
      // Also right for the 32nd, and when the clocks change.
      const at = os.time({ year, month, day: date, hour, min: minute, sec: 0 });
      if (at > now && (next === undefined || at < next)) next = at;
    }
  }
  return next === undefined ? undefined : next * 1000;
}

/** Left out if the times aren't known. */
export function getRestart(this: void): number | undefined {
  return restartsAt;
}

/** Works out the next restart. `true` if it is another one than before. */
export function readRestart(this: void): boolean {
  readTimes();
  const next = findNext();
  if (next === restartsAt) return false;
  restartsAt = next;
  return true;
}
