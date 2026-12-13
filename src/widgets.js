// -----------------------------------------------------------------------------
// Dashboard widgets: `heat_pump` shows the first unit of the account (live
// tiles bound to its features), its mode and its connection, with a button to
// refresh it now.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { heatPump } from './devices/heatPump.js';
import { failureMessage } from './service.js';

const logger = createLogger({ name: 'widgets' });

export const HEAT_PUMP_WIDGET = 'heat_pump';
const ACTIONS = { REFRESH: 'refresh' };

const label = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [HEAT_PUMP_WIDGET]: {
    async get(gladys, { service }) {
      logger.debug(`onWidgetGet <- ${HEAT_PUMP_WIDGET}`);
      const [unit] = service.getUnits();
      if (!unit) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: label(
                'No heat pump yet: check the configuration.',
                'Aucune pompe à chaleur : vérifiez la configuration.',
                'Noch keine Wärmepumpe: Konfiguration prüfen.',
                'Aún no hay bomba de calor: revise la configuración.',
              ),
            },
          ],
        };
      }
      const tile = (key, name) => ({
        type: 'value',
        label: name,
        device_feature: heatPump.featureExternalId(gladys, unit.id, key),
      });
      return {
        ttl_seconds: 300,
        components: [
          { type: 'text', text: unit.name.slice(0, 40), variant: 'heading' },
          tile('roomTemperature', label('Room', 'Pièce', 'Raum', 'Sala')),
          tile('totalPower', label('Power', 'Puissance', 'Leistung', 'Potencia')),
          {
            type: 'status',
            items: [
              {
                label: label('Mode', 'Mode', 'Modus', 'Modo'),
                icon: 'activity',
                value: unit.mode ?? '-',
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: label('Connection', 'Connexion', 'Verbindung', 'Conexión'),
                icon: 'wifi',
                value: unit.online
                  ? label('Online', 'En ligne', 'Online', 'En línea')
                  : label('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
                color: unit.online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
            ],
          },
          {
            type: 'button',
            label: label('Refresh', 'Rafraîchir', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, service }) {
      logger.info(`onWidgetAction <- ${HEAT_PUMP_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      try {
        await service.refresh(config);
      } catch (err) {
        return failureMessage(err);
      }
      return label('Refreshed.', 'Rafraîchi.', 'Aktualisiert.', 'Actualizado.');
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
