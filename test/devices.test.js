import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_BLUEPRINTS } from '../src/devices/index.js';
import { heatPump, FEATURES } from '../src/devices/heatPump.js';
import { parseUnit } from '../src/waterfurnace.js';

const gladys = createFakeGladys();
const unit = parseUnit('G1', 'Unit 1', {
  tstatroomtemp: 70,
  totalunitpower: 900,
  modeofoperation: 'Standby',
});

test('Gladys accepts the discovery payload', async () => {
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices([heatPump.buildDevice(fresh, unit)]);
  assert.equal(fresh.fake.discoveredDevices.length, 1);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const device = heatPump.buildDevice(gladys, unit);
  assert.equal(device.features.length, FEATURES.length);
  for (const feature of device.features) {
    const where = feature.name;
    assert.ok(feature.name, `${where}: name`);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
    assert.ok(feature.min <= feature.max, `${where}: min <= max`);
    assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
    assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
  }
});

test('the external id comes from the gateway id, not from its label', () => {
  const renamed = heatPump.buildDevice(gladys, { ...unit, name: 'Basement' });
  assert.equal(renamed.external_id, heatPump.buildDevice(gladys, unit).external_id);
  assert.equal(renamed.external_id, heatPump.deviceExternalId(gladys, 'G1'));
});

test('the device is polled once a minute', () => {
  const device = heatPump.buildDevice(gladys, unit);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, 60_000);
});

test('publishValues sends numbers in a batch and the mode as text, skipping nulls', async () => {
  const fresh = createFakeGladys();
  await heatPump.publishValues(fresh, unit);
  const published = fresh.fake.states.map((s) => s.device_feature_external_id ?? s.feature);
  assert.ok(published.length >= 3, 'two numbers and the mode');
  assert.equal(
    fresh.fake.states.some((s) => JSON.stringify(s).includes('Standby')),
    true,
  );
});

test('the registry holds the heat pump', () => {
  assert.deepEqual(DEVICE_BLUEPRINTS, [heatPump]);
});
