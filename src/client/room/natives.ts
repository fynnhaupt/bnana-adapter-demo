// The game's natives that the client script uses, by hash: their named versions are only there with
// `americasm-compat-fivem`. Whether a hash is right shows only in the game.

export interface Point {
  x: number;
  y: number;
  z: number;
}

/** The player's own character. */
export function getPlayerPed(this: void): AmericasmNativeHandle {
  return InvokeNativeHandle('0x6471F11FF69D8A77')[0];
}

/** Whether there is something in a ball: a wall or the ground, or also vehicles, people and objects. */
export function isOccupied(
  this: void,
  center: Point,
  radius: number,
  onlyWalls: boolean,
  ignored: AmericasmNativeHandle
): boolean {
  const all = !onlyWalls;
  // Divided, as the native needs a Lua float.
  return InvokeNativeBool(
    '0xBC7CEFEA7DA35C12',
    center,
    radius / 1,
    true, // walls and the ground
    all, // vehicles
    all, // people
    all, // objects
    false,
    ignored,
    false
  )[0];
}
