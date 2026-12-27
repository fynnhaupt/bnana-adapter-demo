// The battery and the signal of each phone. Both are only for show, and only in memory. The battery goes
// down slowly and is charged in a running vehicle. The signal is good near the places of the city.

import type { DeviceState, PhonePlayer } from '@bnana-phone/contracts';
import { getCharacterId } from '../identity';
import { onConsole, toCount, toWhole } from '../lib/console';
import { tell } from '../lib/data';
import { getPlaces } from './places';

type Signal = NonNullable<DeviceState['signal']>;

interface Device {
  battery: number;
  /** From `demo_phone`. It stays, wherever the player goes. */
  signal?: Signal;
  /** What the phone shows. Nothing until it has asked for the first time. */
  shown?: DeviceState;
}

/** So a phone gets at most one push a minute. */
const CHECK_EVERY = 60_000; // ms
const FULL = 100;
/** Each in percent a minute, so a full battery lasts for more than three hours. */
const USE = 0.5;
const CHARGE = 2;
/** The battery sign is small, so the phone only hears of steps like this. */
const STEP = 5; // percent

/** By the character, as `source` is somebody else tomorrow. */
const devices = new Map<string, Device>();

function getDevice(this: void, characterId: string): Device {
  let device = devices.get(characterId);
  if (device === undefined) {
    device = { battery: 90 };
    devices.set(characterId, device);
  }
  return device;
}

function isInRunningVehicle(this: void, source: number): boolean {
  const [netId] = GetPlayerVehicle(source);
  // AmericasM only knows that an engine is off if a script turned it off.
  return netId !== 0 && GetVehicleState(netId)?.engine_on !== false;
}

/** By the distance to the nearest place, as if each one had a mast. Left out if it isn't known. */
function findSignal(this: void, source: number): Signal | undefined {
  const [x, y] = GetPlayerCoords(source);
  if (x === undefined || y === undefined) return undefined;
  let nearest = Infinity;
  for (const { position } of getPlaces()) {
    if (position === undefined) continue;
    nearest = Math.min(nearest, Math.sqrt((position.x - x) ** 2 + (position.y - y) ** 2));
  }
  if (nearest === Infinity) return undefined;
  if (nearest < 1000) return 4;
  if (nearest < 2000) return 3;
  return nearest < 3500 ? 2 : 1;
}

function read(this: void, source: number, { battery, signal }: Device): DeviceState {
  return {
    battery: Math.floor(battery),
    isCharging: isInRunningVehicle(source),
    signal: signal ?? findSignal(source)
  };
}

function getStep(this: void, { battery = FULL }: DeviceState): number {
  return Math.floor(battery / STEP);
}

function looksSame(this: void, a: DeviceState, b: DeviceState): boolean {
  return a.isCharging === b.isCharging && a.signal === b.signal && getStep(a) === getStep(b);
}

/** For the snapshot of a player. */
export function loadDevice(this: void, { source, characterId }: PhonePlayer): DeviceState {
  const device = getDevice(characterId);
  device.shown = read(source, device);
  return device.shown;
}

function show(this: void, characterId: string, device: Device, state: DeviceState): void {
  device.shown = state;
  tell(characterId, 'world', 'deviceChanged', { device: state });
}

function checkDevices(this: void): void {
  for (const id of GetPlayers()) {
    const source = tonumber(id) ?? 0;
    const characterId = getCharacterId(source);
    if (characterId === undefined) continue;

    const device = getDevice(characterId);
    const change = isInRunningVehicle(source) ? CHARGE : -USE;
    // Never quite empty, as the phone still works.
    device.battery = Math.min(Math.max(device.battery + change, 1), FULL);

    const state = read(source, device);
    if (device.shown !== undefined && !looksSame(device.shown, state)) {
      show(characterId, device, state);
    }
  }
}

export function startDevice(this: void): void {
  CreateThread(() => {
    while (true) {
      Wait(CHECK_EVERY);
      checkDevices();
    }
  });

  onConsole('demo_phone', '<player id> <battery 0-100> <signal 0-4>', ([id, percent, bars]) => {
    const source = toCount(id) ?? 0;
    const characterId = getCharacterId(source);
    const battery = toWhole(percent, 0, FULL);
    const signal = toWhole(bars, 0, 4) as Signal | undefined;
    if (characterId === undefined || battery === undefined || signal === undefined)
      return undefined;

    const device = getDevice(characterId);
    device.battery = battery;
    device.signal = signal;
    show(characterId, device, read(source, device));
    return `The phone of player ${id} has ${battery} percent and a signal of ${signal}.`;
  });
}
