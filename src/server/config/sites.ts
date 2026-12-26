import type { Site } from '@bnana-phone/contracts';
import { hoursAgo } from '../lib/values';

// `placeId` is a place of `world`. `bnana-phone-data` gives characters numbers from 555-1000 on, so those below
// are free for businesses.
function createSites(this: void): Site[] {
  return [
    {
      id: 'town-desk',
      name: 'Town Desk',
      tagline: 'Forms, fines and lost keys',
      intro: 'The front desk of the city, without the queue.',
      icon: 'building-2',
      color: 'graphite',
      pages: [
        {
          id: 'towed',
          title: 'Your car is gone?',
          publishedAt: hoursAgo(26),
          text: [
            'Before you report it stolen, look into Garage. We tow what stands in the way of others.',
            'You get it back at the impound lot, once the fee is paid.'
          ],
          placeId: 'impound-lot'
        },
        {
          id: 'price-list',
          title: 'What a mistake costs',
          publishedAt: hoursAgo(290),
          text: ['Pay a fine in Bank. There is no button to refuse it, we looked.'],
          details: [
            { label: 'Too fast', value: '$140' },
            { label: 'Parked across two spaces', value: '$75' }
          ]
        }
      ]
    },
    {
      id: 'the-gull',
      name: 'The Gull',
      tagline: 'News that landed on our roof',
      intro: 'Short stories from the coast, every other day.',
      icon: 'newspaper',
      color: 'blue',
      pages: [
        {
          id: 'mango-truck',
          title: 'Mango truck reaches the market empty',
          publishedAt: hoursAgo(2),
          text: [
            'The driver took the scenic route with the doors open. The scenic route now smells of mango.',
            'Nobody has complained so far.'
          ]
        },
        {
          id: 'bench',
          title: 'New bench faces the wrong way',
          publishedAt: hoursAgo(50),
          text: ['It looks at a wall. Those who tried it say that it is a very calm wall.']
        }
      ]
    },
    {
      id: 'extra-hands',
      name: 'Extra Hands',
      tagline: 'Work for a day',
      intro: 'Somebody always needs help with something.',
      icon: 'briefcase',
      color: 'orange',
      pages: [
        {
          id: 'boxes',
          title: 'Forty boxes, one staircase',
          publishedAt: hoursAgo(1),
          text: ['We have the boxes and the staircase. Bring your knees.'],
          details: [
            { label: 'Pay', value: '$160' },
            { label: 'Start', at: hoursAgo(-5) }
          ],
          number: '555-0119'
        }
      ]
    },
    {
      id: 'second-breakfast',
      name: 'Second Breakfast',
      tagline: 'Café by the gas station',
      intro: 'Open from the first alarm to the last pancake.',
      icon: 'utensils-crossed',
      color: 'red',
      number: '555-0127',
      placeId: 'gas-roadside',
      onDuty: 2,
      pages: [
        {
          id: 'card',
          title: 'On the card today',
          publishedAt: hoursAgo(75),
          text: ['Coffee comes with everything, also with coffee.'],
          details: [
            { label: 'Waffle with too much on it', value: '$11' },
            { label: 'Toast for two', value: '$7' }
          ]
        }
      ]
    }
  ];
}

let sites: Site[] | undefined;

/** Made once, so that their times stay the same. */
export function getSites(this: void): Site[] {
  sites ??= createSites();
  return sites;
}
