// -----------------------------------------------------------------------------
// Device type: HEAT PUMP. One device per WaterFurnace gateway of the account,
// read-only. The platform id is the gateway id (`gwid`), never its label.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'heat-pump';

const temperature = (key, name) => ({
  key,
  name,
  category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.FAHRENHEIT, // the unit reports °F, Gladys converts
  min: -40,
  max: 250,
});

const power = (key, name) => ({
  key,
  name,
  category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
  type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
  unit: DEVICE_FEATURE_UNITS.WATT,
  min: 0,
  max: 100000,
});

// `key` is the feature key (forever) and the key of the parsed values.
export const FEATURES = [
  temperature('roomTemperature', 'Room temperature'),
  {
    key: 'humidity',
    name: 'Room humidity',
    category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
  },
  temperature('heatingSetpoint', 'Heating setpoint'),
  temperature('coolingSetpoint', 'Cooling setpoint'),
  temperature('enteringWater', 'Entering water temperature'),
  temperature('leavingWater', 'Leaving water temperature'),
  temperature('leavingAir', 'Leaving air temperature'),
  power('totalPower', 'Total power'),
  power('compressorPower', 'Compressor power'),
  power('fanPower', 'Fan power'),
  power('auxPower', 'Auxiliary heat power'),
  power('loopPumpPower', 'Loop pump power'),
  {
    key: 'mode',
    name: 'Mode of operation',
    category: DEVICE_FEATURE_CATEGORIES.TEXT,
    type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
    min: 0,
    max: 0,
  },
];

export const heatPump = {
  key: DEVICE_TYPE,
  // Scene triggers this device type fires (declared in the manifest).
  sceneTriggers: ['mode_changed', 'unit_offline'],

  deviceExternalId(gladys, unitId) {
    return gladys.externalIds(DEVICE_TYPE, unitId).device;
  },

  featureExternalId(gladys, unitId, featureKey) {
    return gladys.externalIds(DEVICE_TYPE, unitId).feature(featureKey);
  },

  buildDevice(gladys, unit) {
    const ids = gladys.externalIds(DEVICE_TYPE, unit.id);
    return {
      name: unit.name,
      external_id: ids.device,
      // Polled once a minute by Gladys; the user's interval is applied by the
      // service, which skips the polls in between.
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: FEATURES.map((feature) => ({
        name: feature.name,
        external_id: ids.feature(feature.key),
        category: feature.category,
        type: feature.type,
        ...(feature.unit ? { unit: feature.unit } : {}),
        min: feature.min,
        max: feature.max,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  /** Publish the values of a unit; a register the unit did not answer is skipped. */
  async publishValues(gladys, unit) {
    const numeric = [];
    for (const feature of FEATURES) {
      const value = unit.values[feature.key];
      if (value === null || value === undefined) {
        continue;
      }
      const externalId = this.featureExternalId(gladys, unit.id, feature.key);
      if (typeof value === 'string') {
        await gladys.publishState(externalId, { text: value });
      } else {
        numeric.push({ device_feature_external_id: externalId, state: value });
      }
    }
    if (numeric.length > 0) {
      await gladys.publishStates(numeric);
    }
  },
};
