// -----------------------------------------------------------------------------
// Service: reads the WaterFurnace cloud, publishes the states and fires the
// scene triggers. One read serves every unit of the account, so Gladys polling
// each device never multiplies the cloud requests.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { heatPump } from './devices/heatPump.js';
import { readUnits, WaterFurnaceError } from './waterfurnace.js';

const logger = createLogger({ name: 'service' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

const FAILURE_MESSAGES = {
  credentials: {
    en: 'WaterFurnace refused the email or password.',
    fr: 'WaterFurnace a refusé l’e-mail ou le mot de passe.',
    de: 'WaterFurnace hat E-Mail oder Passwort abgelehnt.',
    es: 'WaterFurnace rechazó el correo o la contraseña.',
  },
  network: {
    en: 'The WaterFurnace cloud cannot be reached.',
    fr: 'Le cloud WaterFurnace est injoignable.',
    de: 'Die WaterFurnace-Cloud ist nicht erreichbar.',
    es: 'No se puede acceder a la nube de WaterFurnace.',
  },
  protocol: {
    en: 'The WaterFurnace cloud answered unexpectedly.',
    fr: 'Le cloud WaterFurnace a répondu de façon inattendue.',
    de: 'Die WaterFurnace-Cloud hat unerwartet geantwortet.',
    es: 'La nube de WaterFurnace respondió de forma inesperada.',
  },
};

export function failureMessage(err) {
  return FAILURE_MESSAGES[err instanceof WaterFurnaceError ? err.code : 'protocol'];
}

const isOffline = (unit) =>
  Boolean(unit.error) || Object.values(unit.values).every((value) => value === null);

export function createService(gladys, { read = readUnits } = {}) {
  // id -> { id, name, values, online, lastMode }
  const units = new Map();
  let lastRefresh;
  let inflight;
  let connected;

  async function setConnected(ok, err) {
    if (connected === ok) {
      return;
    }
    connected = ok;
    await gladys
      .setConnectionStatus(ok, ok ? undefined : failureMessage(err))
      .catch((e) => logger.debug('setConnectionStatus failed', e));
  }

  async function fire(key, unit, data) {
    try {
      await gladys.publishSceneEvent(key, {
        device: heatPump.deviceExternalId(gladys, unit.id),
        unit_name: unit.name,
        ...data,
      });
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }

  async function applyUnit(fresh) {
    const known = units.get(fresh.id);
    const offline = isOffline(fresh);
    const entry = {
      id: fresh.id,
      name: fresh.name,
      values: offline && known ? known.values : fresh.values,
      online: !offline,
      mode: known?.mode ?? null,
    };
    units.set(fresh.id, entry);

    if (offline) {
      // Fire on the transition only: not at every poll of a unit that stays off.
      if (known?.online !== false) {
        await fire('unit_offline', entry, {});
      }
      return;
    }
    try {
      await heatPump.publishValues(gladys, fresh);
    } catch (err) {
      // Typically a device the user has not created yet in Gladys.
      logger.debug(`Publishing ${fresh.id} failed: ${err.message}`);
    }
    const mode = fresh.values.mode;
    if (mode !== null) {
      if (known?.mode && known.mode !== mode) {
        await fire('mode_changed', entry, { mode, previous_mode: known.mode });
      }
      entry.mode = mode;
    }
  }

  async function doRefresh(config) {
    try {
      const fresh = await read(config);
      lastRefresh = Date.now();
      for (const unit of fresh) {
        await applyUnit(unit);
      }
      await setConnected(true);
      return [...units.values()];
    } catch (err) {
      logger.error(`Refresh failed: ${err.message}`);
      // The account is unreachable: every known unit is out of reach.
      for (const unit of [...units.values()]) {
        if (unit.online) {
          await applyUnit({ id: unit.id, name: unit.name, values: unit.values, error: err });
        }
      }
      await setConnected(false, err);
      throw err;
    }
  }

  return {
    /** Read the cloud now. Concurrent callers share one request. */
    refresh(config) {
      inflight ??= doRefresh(config).finally(() => {
        inflight = undefined;
      });
      return inflight;
    },

    /**
     * Refresh when the user's interval elapsed. Resolves `true` when the cloud
     * was read, `false` when the poll was skipped.
     */
    async refreshIfDue(config) {
      if (
        lastRefresh !== undefined &&
        Date.now() - lastRefresh < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
      ) {
        return false;
      }
      await this.refresh(config);
      return true;
    },

    /** Discovery payload: the units found in the account. */
    async discover(config) {
      const found = await this.refresh(config);
      return found.map((unit) => heatPump.buildDevice(gladys, unit));
    },

    /** Units seen so far. */
    getUnits() {
      return [...units.values()];
    },

    /** The unit owning a device external_id. */
    findUnitByDevice(externalId) {
      return [...units.values()].find(
        (unit) => heatPump.deviceExternalId(gladys, unit.id) === externalId,
      );
    },
  };
}
