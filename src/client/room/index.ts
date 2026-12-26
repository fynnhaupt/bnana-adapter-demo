// Looks for free room for a vehicle near the player. Only the game knows walls and what stands around, so
// the server asks for it before it puts a vehicle there.

import { getPlayerPed, isOccupied, type Point } from './natives';

/** From the view of the player, in degrees: in front first, behind last. */
const ANGLES = [0, 30, -30, 60, -60, 90, -90, 135, -135, 180];
const DISTANCES = [5, 7, 9]; // m

/** What a player's place is above the ground. */
const HIP = 1; // m
/** More than this up is a roof, and more than this down a drop. */
const STEP = 2; // m

// The balls that stand for the vehicle, one behind the other. They end just above the ground, or a slope would
// count as a wall.
const BALL = 1.1; // m
const BALL_HEIGHT = 1.5; // m
const BALLS = [-1.8, 0, 1.8]; // m
/** For the way there: a vehicle must not stand behind a wall. */
const WAY_BALL = 0.3; // m

/** How high a vehicle has to stand there. `undefined` where it goes down. */
function getHeight(this: void, x: number, y: number, playerZ: number): number | undefined {
  const ground = GetGroundZAt(x, y);
  // Under a roof the game only tells how high that one is.
  if (ground === undefined || ground + HIP - playerZ > STEP) return playerZ;
  return playerZ - (ground + HIP) > STEP ? undefined : ground + HIP;
}

function findRoom(this: void, heading: number): Point | undefined {
  const [x, y, z] = GetPlayerCoords();
  if (x === undefined || y === undefined || z === undefined) return undefined;
  const ped = getPlayerPed();
  const ahead = { x: -Math.sin(heading), y: Math.cos(heading) };

  const isFree = (spot: Point) =>
    !BALLS.some((offset) =>
      isOccupied(
        {
          x: spot.x + ahead.x * offset,
          y: spot.y + ahead.y * offset,
          z: spot.z - HIP + BALL_HEIGHT
        },
        BALL,
        false,
        ped
      )
    );
  const isInReach = (spot: Point, distance: number) => {
    for (let gone = 1; gone < distance; gone += 0.5) {
      const part = gone / distance;
      const center = {
        x: x + (spot.x - x) * part,
        y: y + (spot.y - y) * part,
        z: z + (spot.z - z) * part
      };
      if (isOccupied(center, WAY_BALL, true, ped)) return false;
    }
    return true;
  };

  for (const distance of DISTANCES) {
    for (const angle of ANGLES) {
      const direction = heading + (angle * Math.PI) / 180;
      const spotX = x - Math.sin(direction) * distance;
      const spotY = y + Math.cos(direction) * distance;
      const spotZ = getHeight(spotX, spotY, z);
      if (spotZ === undefined) continue;
      const spot = { x: spotX, y: spotY, z: spotZ };
      if (isFree(spot) && isInReach(spot, distance)) return spot;
    }
  }
  return undefined;
}

export function startRoom(this: void): void {
  RegisterNetEvent('bnana-phone-adapter-demo:findRoom');
  AddEventHandler('bnana-phone-adapter-demo:findRoom', (id, heading) => {
    const spot = findRoom(heading);
    TriggerServerEvent('bnana-phone-adapter-demo:roomFound', id, spot?.x, spot?.y, spot?.z);
  });
}
