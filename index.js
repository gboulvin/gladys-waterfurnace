// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The cloud
// reads live in src/service.js, the device in src/devices/heatPump.js.
// Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createService, failureMessage } from './src/service.js';
import { ACTIONS, SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Discovery: Gladys asks for the list of devices.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(await service.discover(config));
});

// Every feature is read-only: nothing to set.
gladys.onSetValue(async (device, feature) => {
  throw new Error(`${feature.external_id} is read-only`);
});

// Polling: one read of the cloud serves every unit, at the user's interval.
gladys.onPoll(async (device) => {
  try {
    if (!(await service.refreshIfDue(config))) {
      logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
    }
  } catch (err) {
    logger.error(`onPoll failed for ${device.external_id}: ${err.message}`);
  }
});

for (const [actionKey, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(actionKey, (fields) => handler(gladys, { fields, config, service }));
}

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, service }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, service }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config, service }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await initialize();
});

async function initialize() {
  if (!config.email || !config.password) {
    await gladys.setConnectionStatus(false, {
      en: 'Fill in your WaterFurnace email and password.',
      fr: 'Renseignez votre e-mail et mot de passe WaterFurnace.',
      de: 'WaterFurnace-E-Mail und -Passwort eintragen.',
      es: 'Introduzca su correo y contraseña de WaterFurnace.',
    });
    return;
  }
  try {
    // Idempotent (upsert by external_id): also refreshes the states.
    await gladys.publishDiscoveredDevices(await service.discover(config));
    refreshWidgets(gladys);
  } catch (err) {
    // The service already reported the connection status.
    logger.error(`Initialization failed: ${failureMessage(err).en}`);
  }
}

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await initialize();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the WaterFurnace integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
