// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), and the manifest `actions` buttons
// of the Configuration screen. Scene TRIGGERS are fired by the service
// (src/service.js).
//
// Never fire a scene event as a consequence of a received action: a scene bound
// to that event would loop through the integration. A refresh may still fire
// events, since they come from the unit changing, not from the action itself.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { failureMessage } from './service.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Refresh the readings of a unit now, instead of waiting for the next poll.
  async refresh_unit(gladys, { fields, config, service }) {
    logger.info(`Scene action refresh_unit <- ${fields.device}`);
    await service.refresh(config);
    const unit = service.findUnitByDevice(fields.device);
    if (!unit) {
      throw new Error(`Unknown device ${fields.device}`);
    }
    return { refreshed: unit.online, mode: unit.mode ?? '' };
  },
};

export const ACTIONS = {
  async test_connection(gladys, { config, service }) {
    logger.info('Action test_connection');
    try {
      const units = await service.refresh(config);
      const count = units.length;
      return {
        en: `Connected: ${count} unit(s) found.`,
        fr: `Connecté : ${count} unité(s) trouvée(s).`,
        de: `Verbunden: ${count} Gerät(e) gefunden.`,
        es: `Conectado: ${count} unidad(es) encontrada(s).`,
      };
    } catch (err) {
      return failureMessage(err);
    }
  },
};
