import type { Place, WorldDomain } from '@bnana-phone/contracts';

type WorldPlace = WorldDomain['snapshot']['places'][number];

// A few spots in the world. Replace them with those of your server. `other` places are not on the map, but
// sites, mails and vehicles can lead there.
const PLACES: WorldPlace[] = [
  {
    kind: 'gas',
    id: 'gas-roadside',
    name: 'Roadside gas',
    area: 'Harbor',
    position: { x: -5285.5, y: 3507, z: 65.7 }
  },
  {
    kind: 'gas',
    id: 'gas-west',
    name: 'West end gas',
    area: 'Port Gellhorn',
    position: { x: -6342.6, y: 3516.9, z: 8.6 }
  },
  {
    kind: 'atm',
    id: 'atm-beach',
    name: 'Beach bank',
    area: 'Ocean Beach',
    position: { x: 1638.4, y: 35, z: 3.2 }
  },
  {
    kind: 'atm',
    id: 'atm-north',
    name: 'North bank',
    area: 'Ocean Beach',
    position: { x: 1753, y: 1304.7, z: 3.9 }
  },
  {
    kind: 'garage',
    id: 'garage-harbor',
    name: 'Harbor lot',
    area: 'Harbor',
    position: { x: -5284.2, y: 3466.2, z: 65.9 }
  },
  {
    kind: 'shop',
    id: 'shop-west',
    name: 'Corner store',
    area: 'Port Gellhorn',
    position: { x: -6361.7, y: 3532.3, z: 6.9 }
  },
  {
    kind: 'other',
    id: 'impound-lot',
    name: 'Impound lot',
    area: 'Harbor',
    position: { x: -5281.5, y: 3433.3, z: 65.8 }
  },
  {
    kind: 'other',
    id: 'hospital',
    name: 'Hospital',
    area: 'Vice City',
    position: { x: -1059.6, y: 900.8, z: 6 }
  }
];

export function getPlaces(this: void): WorldPlace[] {
  return PLACES;
}

/** Without its id, as vehicles want it. */
export function getPlace(this: void, placeId: string): Omit<Place, 'id'> | undefined {
  const place = PLACES.find(({ id }) => id === placeId);
  return place && { name: place.name, area: place.area, position: place.position };
}
