import type { CatalogueApp } from '@bnana-phone/contracts';

/** The apps in the App Store. In this demo they are only entries there, without an app behind them. */
export const CATALOGUE: CatalogueApp[] = [
  {
    id: 'demo-tide-table',
    name: 'Tide Table',
    icon: 'anchor',
    color: 'teal',
    tagline: 'When the water comes and goes',
    about: 'High and low water for every pier in the city, a week ahead.',
    maker: 'Sandbar Software',
    isNew: true,
    badge: 1
  },
  {
    id: 'demo-pit-lane',
    name: 'Pit Lane',
    icon: 'trophy',
    color: 'red',
    tagline: 'Lap times of the whole city',
    about: 'Compare your best laps with friends and see who holds the record this week.',
    maker: 'Sandbar Software',
    isNew: false,
    badge: 0
  },
  {
    id: 'demo-front-door',
    name: 'Front Door',
    icon: 'house',
    color: 'orange',
    tagline: 'Who has a key to your place',
    about: 'Lend a key for a day and take it back without changing the lock.',
    maker: 'Two Palms Studio',
    isNew: false,
    badge: 0
  }
];
