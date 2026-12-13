import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/service.js';
import { parseUnit, WaterFurnaceError } from '../src/waterfurnace.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ email: 'a@b.c', password: 'x', poll_frequency: 300 });
const unitWith = (mode, extra = {}) =>
  parseUnit('G1', 'Unit 1', { modeofoperation: mode, tstatroomtemp: 70, ...extra });

function setup(replies) {
  const gladys = createFakeGladys();
  const queue = [...replies];
  let calls = 0;
  const read = async () => {
    calls += 1;
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next instanceof Error) throw next;
    return next;
  };
  return { gladys, service: createService(gladys, { read }), calls: () => calls };
}

test('the first read fires no mode_changed, a change does', async () => {
  const { gladys, service } = setup([
    [unitWith('Standby')],
    [unitWith('Standby')],
    [unitWith('Heating')],
  ]);
  await service.refresh(config);
  await service.refresh(config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await service.refresh(config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, 'mode_changed');
  assert.equal(data.mode, 'Heating');
  assert.equal(data.previous_mode, 'Standby');
  assert.equal(data.unit_name, 'Unit 1');
  assert.equal(data.device, service.getUnits()[0] && gladys.externalIds('heat-pump', 'G1').device);
});

test('unit_offline fires once per outage and again after a recovery', async () => {
  const dead = { id: 'G1', name: 'Unit 1', error: new Error('no answer') };
  const { gladys, service } = setup([
    [unitWith('Standby')],
    [dead],
    [dead],
    [unitWith('Standby')],
    [dead],
  ]);
  for (let i = 0; i < 5; i += 1) await service.refresh(config);
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys, ['unit_offline', 'unit_offline']);
});

test('an unreachable account marks the known units offline and rejects', async () => {
  const down = new WaterFurnaceError('network', 'down');
  const { gladys, service } = setup([[unitWith('Standby')], down]);
  await service.refresh(config);
  await assert.rejects(service.refresh(config), { code: 'network' });
  assert.equal(service.getUnits()[0].online, false);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['unit_offline'],
  );
});

test('the poller reads at the interval of the config and shares one request', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { service, calls } = setup([[unitWith('Standby')]]);
  assert.equal(await service.refreshIfDue(config), true);
  t.mock.timers.tick(120_000);
  assert.equal(await service.refreshIfDue(config), false);
  t.mock.timers.tick(180_000);
  assert.equal(await service.refreshIfDue(config), true);
  assert.equal(calls(), 2);
  await Promise.all([service.refresh(config), service.refresh(config)]);
  assert.equal(calls(), 3, 'concurrent refreshes share one read');
});

test('discover builds one device per unit', async () => {
  const { service } = setup([[unitWith('Standby')]]);
  const devices = await service.discover(config);
  assert.equal(devices.length, 1);
  assert.equal(devices[0].name, 'Unit 1');
});
