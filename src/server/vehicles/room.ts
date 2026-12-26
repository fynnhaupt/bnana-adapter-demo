// Asks the game of a player where there is free room for a vehicle, as the server knows no walls.

export interface Room {
  x: number;
  y: number;
  z: number;
  heading: number;
}

/** So long the game of the player has to answer. */
const PATIENCE = 2000; // ms
const LOOK_EVERY = 40; // ms
/** A little more than the client looks. A client can send any place, but gets none further away. */
const REACH = 12; // m

interface Question {
  source: number;
  hasAnswer: boolean;
  spot?: { x: number; y: number; z: number };
}

const questions = new Map<number, Question>();
let lastId = 0;

/** Not true for NaN either. */
function isNear(this: void, value: unknown, middle: number): value is number {
  return typeof value === 'number' && value >= middle - REACH && value <= middle + REACH;
}

/** Waits for the answer. Nothing if there is no room, or nobody answers. */
export function findRoom(this: void, source: number): Room | undefined {
  const heading = GetPlayerHeading(source) ?? 0;
  lastId += 1;
  const id = lastId;
  const question: Question = { source, hasAnswer: false };
  questions.set(id, question);
  TriggerClientEvent('bnana-phone-adapter-demo:findRoom', source, id, heading);
  for (let waited = 0; waited < PATIENCE && !question.hasAnswer; waited += LOOK_EVERY) {
    Wait(LOOK_EVERY);
  }
  questions.delete(id);
  return question.spot && { ...question.spot, heading };
}

export function startRoom(this: void): void {
  RegisterNetEvent('bnana-phone-adapter-demo:roomFound');
  AddEventHandler('bnana-phone-adapter-demo:roomFound', (id, spotX, spotY, spotZ) => {
    const question = questions.get(id);
    if (question === undefined || question.source !== source || question.hasAnswer) return;

    question.hasAnswer = true;
    const [x, y, z] = GetPlayerCoords(question.source);
    if (x === undefined || y === undefined || z === undefined) return;
    if (isNear(spotX, x) && isNear(spotY, y) && isNear(spotZ, z)) {
      question.spot = { x: spotX, y: spotY, z: spotZ };
    }
  });
}
