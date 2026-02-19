import { EventEmitter } from 'events';

type ConfigUpdateEvent = {
  gatewayId?: string;
  siteId?: string;
  reason: string;
  at: string;
};

const emitter = new EventEmitter();

export const configEvents = {
  publish(event: ConfigUpdateEvent) {
    emitter.emit('config-update', event);
  },
  subscribe(listener: (event: ConfigUpdateEvent) => void) {
    emitter.on('config-update', listener);
    return () => emitter.off('config-update', listener);
  },
};
