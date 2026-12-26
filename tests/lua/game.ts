import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { onTestFinished } from 'vitest';
import { LuaFactory } from 'wasmoon';
import { SERVER_BUNDLE } from './build.ts';

/** The functions of `game.lua`. An empty table comes back as `{}`, also for a list. */
type Fake = {
  start: (resourceName: string) => void;
  run: (file: string, code: string) => void;
  getPrinted: () => unknown;
  getProblems: () => unknown;
};

const root = resolve(import.meta.dirname, '../..');
const FAKE_GAME = readFileSync(join(import.meta.dirname, 'game.lua'), 'utf8');

export const RESOURCE_NAME = /^name = "(.+)"$/m.exec(
  readFileSync(join(root, 'resource.toml'), 'utf8')
)![1];

function toList<Item>(table: unknown): Item[] {
  return Array.isArray(table) ? (table as Item[]) : [];
}

/** Starts the server script in a Lua VM of its own, until the test ends. */
export async function startServer() {
  const engine = await new LuaFactory().createEngine({ enableProxy: false });
  onTestFinished(() => engine.global.close());
  engine.doStringSync(FAKE_GAME);
  const fake = engine.global.get('fake') as Fake;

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

  fake.start(RESOURCE_NAME);
  checked(() => fake.run('server.lua', readFileSync(SERVER_BUNDLE, 'utf8')));

  return {
    /** What the script has printed, the oldest first. */
    get printed() {
      return toList<string>(fake.getPrinted());
    }
  };
}
