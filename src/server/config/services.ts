import type { Service } from '@bnana-phone/contracts';
import { tellAll } from '../lib/data';

const services: Service[] = [
  { id: 'police', name: 'Police', number: '911', icon: 'siren', color: 'blue', isOnDuty: true },
  {
    id: 'ambulance',
    name: 'Ambulance',
    number: '912',
    icon: 'ambulance',
    color: 'red',
    isOnDuty: true
  },
  {
    id: 'mechanic',
    name: 'Mechanic',
    number: '913',
    icon: 'wrench',
    color: 'orange',
    isOnDuty: false
  },
  {
    id: 'taxi',
    name: 'Taxi',
    number: '914',
    icon: 'car-taxi-front',
    color: 'yellow',
    isOnDuty: true
  }
];

export function getServices(this: void): Service[] {
  return services;
}

/** Call this when the first of a job goes on duty, or the last goes off. `false` without such a service. */
export function setDuty(this: void, serviceId: string, isOnDuty: boolean): boolean {
  const service = services.find(({ id }) => id === serviceId);
  if (service === undefined) return false;
  if (service.isOnDuty !== isOnDuty) {
    service.isOnDuty = isOnDuty;
    tellAll('config', 'dutyChanged', { serviceId, isOnDuty });
  }
  return true;
}
