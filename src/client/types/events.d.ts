// The events that the client script handles.
interface AmericasmClientEvents extends AmericasmDefineEvents<{
  /**
   * From the server: asks for free room for a vehicle near the player, who looks in the direction of
   * `heading`, in radians. Handled in `src/client/room/index.ts`.
   */
  'bnana-phone-adapter-demo:findRoom': (this: void, id: number, heading: number) => void;
}> {}
