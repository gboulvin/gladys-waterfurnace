import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/service.js';
import { ACTIONS, SCENE_ACTIONS } from '../src/scenes.js';
import { parseUnit, WaterFurnaceError } from '../src/waterfurnace.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ email: 'a@b.c', password: 'x' });
const units = [parseUnit('G1', 'Unit 1', { modeofoperation: 'Cooling', tstatroomtemp: 72 })];

test('refresh_unit refreshes and returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, { read: async () => units });
  const device = gladys.externalIds('heat-pump', 'G1').device;
  const out = await SCENE_ACTIONS.refresh_unit(gladys, { fields: { device }, config, service });
  assert.deepEqual(out, { refreshed: true, mode: 'Cooling' });
});

test('refresh_unit fails for an unknown device', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, { read: async () => units });
  await assert.rejects(
    SCENE_ACTIONS.refresh_unit(gladys, { fields: { device: 'nope' }, config, service }),
    /Unknown device/,
  );
});

test('test_connection reports the number of units, or the failure', async () => {
  const gladys = createFakeGladys();
  const ok = createService(gladys, { read: async () => units });
  const message = await ACTIONS.test_connection(gladys, { config, service: ok });
  assert.match(message.en, /1 unit/);

  const bad = createService(createFakeGladys(), {
    read: async () => {
      throw new WaterFurnaceError('credentials', 'refused');
    },
  });
  const failure = await ACTIONS.test_connection(gladys, { config, service: bad });
  assert.match(failure.en, /email or password/);
  assert.ok(failure.fr && failure.de && failure.es);
});
