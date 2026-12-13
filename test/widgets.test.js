import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/service.js';
import { HEAT_PUMP_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { heatPump } from '../src/devices/heatPump.js';
import { parseUnit } from '../src/waterfurnace.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ email: 'a@b.c', password: 'x' });
const widget = WIDGETS[HEAT_PUMP_WIDGET];

async function content(read) {
  const gladys = createFakeGladys();
  const service = createService(gladys, { read });
  await service.refresh(config).catch(() => {});
  return {
    gladys,
    service,
    content: await widget.get(gladys, {
      settings: {},
      language: 'en',
      units: 'metric',
      config,
      service,
    }),
  };
}

test('the widget content is rendered exactly as sent', async () => {
  const { content: c } = await content(async () => [
    parseUnit('G1', 'Unit 1', { modeofoperation: 'Heating', tstatroomtemp: 70 }),
  ]);
  assert.deepEqual(validateWidgetContent(c), []);
});

test('the live tiles reference features the device publishes', async () => {
  const { gladys, content: c } = await content(async () => [parseUnit('G1', 'Unit 1', {})]);
  const ids = new Set(
    heatPump.buildDevice(gladys, { id: 'G1', name: 'x' }).features.map((f) => f.external_id),
  );
  const tiles = c.components.filter((component) => component.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('the empty widget is valid too', async () => {
  const { content: c } = await content(async () => []);
  assert.deepEqual(validateWidgetContent(c), []);
});

test('the refresh button refreshes, an unknown action throws', async () => {
  const { gladys, service } = await content(async () => [parseUnit('G1', 'Unit 1', {})]);
  const message = await widget.action(gladys, { actionKey: 'refresh', config, service });
  assert.ok(message.en);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', config, service }));
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  assert.doesNotThrow(() => refreshWidgets(gladys));
});
