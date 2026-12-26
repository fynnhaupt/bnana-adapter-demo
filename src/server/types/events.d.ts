// The events that the server script handles. The types say what our own client sends. Another one can send
// anything, so every argument is checked.
interface AmericasmServerEvents extends AmericasmDefineEvents<{
  /**
   * From a client: where there is free room for a vehicle, or nothing if there is none. Handled in
   * `src/server/vehicles/room.ts`.
   */
  'bnana-phone-adapter-demo:roomFound': (
    this: void,
    id: number,
    x?: number,
    y?: number,
    z?: number
  ) => void;
}> {}
