// What the server offers in the phone: services, sites, apps for the App Store and the defaults.

import type { Provider } from '@bnana/contracts';
import { onConsole } from '../lib/console';
import { getData, onDataStart } from '../lib/data';
import { CATALOGUE } from './catalogue';
import { getServices, setDuty } from './services';
import { getSites } from './sites';

const config: Provider<'config'> = {
  contract: 1,
  load: () => ({
    // For example `['radio']`, if your server doesn't want that app.
    hiddenApps: [],
    // Only what differs from the defaults of core. The second is for what each device has of its own.
    defaultSettings: { ringtone: 'Arcade' },
    defaultDeviceSettings: { phone: { color: 'yellow' } },
    catalogue: CATALOGUE,
    services: getServices(),
    sites: getSites()
  }),
  actions: {}
};

export function startConfig(this: void): void {
  onDataStart(() => {
    getData().provide('config', config);
  });

  onConsole('demo_duty', '<service> <on|off>', ([serviceId, state]) => {
    if (state !== 'on' && state !== 'off') return undefined;
    return setDuty(serviceId, state === 'on')
      ? `${serviceId} is ${state} duty.`
      : `There is no service "${serviceId}".`;
  });
}
