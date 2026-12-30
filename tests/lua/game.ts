import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { ActionHandler, AdapterDomain, Domains, Identity } from '@bnana-phone/contracts';
import { onTestFinished } from 'vitest';
import { LuaFactory } from 'wasmoon';
import { SERVER_BUNDLE } from './build.ts';

interface Player {
  account: string;
  name: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  bucket: number;
}

interface World {
  hour?: number;
  minute?: number;
  isFrozen?: boolean;
  weather?: string;
}

interface PlannedWeather {
  weather: string;
  hours: number;
}

interface Settings {
  findNumberTakes: number;
  vehicleTakes: number;
  room: 'free' | 'none' | 'far' | 'silent';
  pushFails: boolean;
  controlsWeather: boolean;
  stoppedVehicle: number;
}

interface Outcome {
  isFine: boolean;
  result: unknown;
}

/** The functions of `game.lua`. An empty table comes back as `{}`, also for a list. */
type Fake = {
  start: (resourceName: string) => void;
  run: (file: string, code: string) => void;
  tick: (ms: number) => void;
  connect: (id: number, player: Player) => void;
  disconnect: (id: number) => void;
  setPlayer: (id: number, name: string, value: unknown) => void;
  setWorld: (world: World) => void;
  planWeather: (plan: PlannedWeather[]) => void;
  set: (name: string, value: unknown) => void;
  setConvar: (name: string, value: string) => void;
  moveVehicle: (netId: number, x: number, y: number, z: number) => void;
  removeVehicle: (netId: number) => void;
  stopData: () => void;
  startResource: (name: string) => void;
  identify: (id: number) => Identity | undefined;
  request: (
    key: number,
    id: number,
    domain: string,
    action?: string,
    payload?: object,
    requestId?: string
  ) => void;
  getResult: (key: number) => Outcome | null | undefined;
  command: (from: number, name: string, args: string[]) => void;
  getProviders: () => unknown;
  getVehicles: () => unknown;
  getPrinted: () => unknown;
  getPushed: () => unknown;
  getMails: () => unknown;
  getProblems: () => unknown;
};

type Handler<
  Name extends AdapterDomain,
  Key extends keyof Domains[Name]['actions']
> = ActionHandler<Domains[Name]['actions'][Key]>;

const DATA = 'bnana-phone-data';
const TICK = 40; // ms, as the server has 25 a second

const root = resolve(import.meta.dirname, '../..');
const FAKE_GAME = readFileSync(join(import.meta.dirname, 'game.lua'), 'utf8');

export const RESOURCE_NAME = /^name = "(.+)"$/m.exec(
  readFileSync(join(root, 'resource.toml'), 'utf8')
)![1];

export function toList<Item>(table: unknown): Item[] {
  return Array.isArray(table) ? (table as Item[]) : [];
}

/** Starts the server script in a Lua VM of its own, until the test ends. */
export async function startServer() {
  const engine = await new LuaFactory().createEngine({ enableProxy: false });
  onTestFinished(() => engine.global.close());
  engine.doStringSync(FAKE_GAME);
  const fake = engine.global.get('fake') as Fake;
  let requests = 0;

  /** Fails the test for what the fake game doesn't know, even if the script caught the error. */
  function checked<Result>(run: () => Result): Result {
    let result: Result;
    try {
      result = run();
    } finally {
      const problems = toList<string>(fake.getProblems());
      // eslint-disable-next-line no-unsafe-finally -- says more than the error it comes from
      if (problems.length > 0) throw new Error(problems.join('\n'));
    }
    return result;
  }

  function advance(ms: number) {
    for (let passed = 0; passed < ms; passed += TICK) checked(() => fake.tick(TICK));
  }

  /** Asks and doesn't wait. The function it returns lets time pass until the answer is there. */
  function begin<Answer>(id: number, domain: string, action?: string, payload?: object, key = '') {
    requests += 1;
    const request = requests;
    checked(() => fake.request(request, id, domain, action, payload, key || `request-${request}`));
    return (): Answer => {
      for (let tick = 0; tick < 100; tick += 1) {
        const outcome = fake.getResult(request);
        if (outcome) {
          if (!outcome.isFine) throw new Error(String(outcome.result));
          return outcome.result as Answer;
        }
        advance(TICK);
      }
      throw new Error(`No answer from ${domain}`);
    };
  }

  fake.start(RESOURCE_NAME);
  checked(() => fake.run('server.lua', readFileSync(SERVER_BUNDLE, 'utf8')));

  return {
    advance,
    /** Lets a long time pass at once. */
    skip: (ms: number) => checked(() => fake.tick(ms)),

    /** A player, whose account is made of the name. */
    connect(id: number, name: string, player: Partial<Player> = {}) {
      const place = { x: 100, y: 200, z: 10, heading: 0, bucket: 0 };
      fake.connect(id, { account: name.toLowerCase(), name, ...place, ...player });
    },
    disconnect: (id: number) => fake.disconnect(id),
    /** Into a vehicle, where 0 is the seat of the driver, or out with nothing. */
    sitIn(id: number, netId?: number, seat = 0) {
      fake.setPlayer(id, 'netId', netId);
      fake.setPlayer(id, 'seat', seat);
    },
    setPosition: (id: number, x?: number) => fake.setPlayer(id, 'x', x),
    setWorld: (world: World) => fake.setWorld(world),
    /** From the next tick on. An empty plan ends the one that runs. */
    planWeather: (plan: PlannedWeather[]) => fake.planWeather(plan),
    set: <Name extends keyof Settings>(name: Name, value: Settings[Name]) => fake.set(name, value),
    setConvar: (name: string, value: string) => fake.setConvar(name, value),
    moveVehicle: fake.moveVehicle,
    removeVehicle: (netId: number) => fake.removeVehicle(netId),

    stopData: () => fake.stopData(),
    startResource: (name = DATA) => checked(() => fake.startResource(name)),

    identify: (id: number) => checked(() => fake.identify(id)) ?? undefined,
    load: <Name extends AdapterDomain>(id: number, domain: Name) =>
      begin<Domains[Name]['snapshot']>(id, domain)(),
    /** An action, as far as its first wait. Call the result for the answer. */
    begin: <Name extends AdapterDomain, Key extends keyof Domains[Name]['actions'] & string>(
      id: number,
      domain: Name,
      action: Key,
      payload: Parameters<Handler<Name, Key>>[1],
      requestId?: string
    ) => begin<ReturnType<Handler<Name, Key>>>(id, domain, action, payload as object, requestId),

    /** A line in the console of the server, or in the chat of a player. */
    command(line: string, from = 0) {
      const [name, ...args] = line.split(' ');
      checked(() => fake.command(from, name, args));
    },

    get providers() {
      return toList<string>(fake.getProviders());
    },
    /** What stands in the world. */
    get vehicles() {
      return toList<{
        netId: number;
        model: string;
        pos: { x: number; y: number; z: number };
        options: { plate: string; color_primary: number; routing_bucket: number };
      }>(fake.getVehicles());
    },
    /** What the script has printed, the oldest first. */
    get printed() {
      return toList<string>(fake.getPrinted());
    },
    /** The news it has sent, the oldest first. */
    get pushed() {
      return toList<{
        domain: string;
        target: number | 'all';
        event: string;
        data: Record<string, unknown>;
      }>(fake.getPushed());
    },
    get mails() {
      return toList<{ characterId: string; mail: { subject: string } }>(fake.getMails());
    }
  };
}
