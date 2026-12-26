import { readFileSync } from 'node:fs';
import { expect, onTestFinished, test } from 'vitest';
import { LuaFactory } from 'wasmoon';
import { CLIENT_BUNDLE } from './build.ts';

// The player stands at 100, 200 with the hip at 11 and looks along +y.
const GAME = `
  local handlers = {}
  function RegisterNetEvent() end
  function AddEventHandler(name, handler) handlers[name] = handler end
  function TriggerServerEvent(name, id, x, y, z) answer = { name = name, id = id, x = x, y = y, z = z } end
  function GetPlayerCoords() return 100.0, 200.0, 11.0 end
  function GetGroundZAt(x, y) return ground(x, y) end
  function InvokeNativeHandle(hash)
    assert(hash == '0x6471F11FF69D8A77', hash)
    return { 0, 1, 1 }
  end
  function InvokeNativeBool(hash, center, radius, walls, vehicles)
    assert(hash == '0xBC7CEFEA7DA35C12', hash)
    assert(math.type(radius) == 'float')
    return isOccupied(center.x, center.y, center.z, vehicles)
  end
  function ask()
    handlers['bnana-phone-adapter-demo:findRoom'](7, 0.0)
    return answer
  end
`;

/** `world` is Lua, with what stands around and how high the ground is. */
async function findRoom(world: { occupied?: string; ground?: string }) {
  const engine = await new LuaFactory().createEngine({ enableProxy: false });
  onTestFinished(() => engine.global.close());
  engine.doStringSync(GAME);
  engine.doStringSync(`
    function isOccupied(x, y, z, all) return ${world.occupied ?? 'false'} end
    function ground(x, y) return ${world.ground ?? '10.0'} end
  `);
  engine.doStringSync(readFileSync(CLIENT_BUNDLE, 'utf8'));
  return engine.doStringSync('return ask()') as {
    name: string;
    id: number;
    x?: number;
    y?: number;
    z?: number;
  };
}

test('takes the place in front of the player if it is free', async () => {
  expect(await findRoom({})).toMatchObject({
    name: 'bnana-phone-adapter-demo:roomFound',
    id: 7,
    x: 100,
    y: 205,
    z: 11
  });
});

test('takes another place if something stands there', async () => {
  const room = await findRoom({ occupied: 'all and y > 201' });
  expect(room.y).toBeLessThan(200);
});

test('does not go through a wall', async () => {
  // Thin, so that behind it there would be room.
  const room = await findRoom({ occupied: 'y > 202 and y < 202.6' });
  expect(room.y).toBeLessThan(202);
});

test('finds nothing where all is full or goes down', async () => {
  expect((await findRoom({ occupied: 'true' })).x).toBeUndefined();
  expect((await findRoom({ ground: '2.0' })).x).toBeUndefined();
});

test('follows a slope, but stays under a roof', async () => {
  expect((await findRoom({ ground: '10.5' })).z).toBe(11.5);
  expect((await findRoom({ ground: '18.0' })).z).toBe(11);
});
