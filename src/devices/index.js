// -----------------------------------------------------------------------------
// Device registry: the device types of the integration. WaterFurnace has one,
// the heat pump (one device per gateway, built from the units the cloud lists).
// -----------------------------------------------------------------------------

import { heatPump } from './heatPump.js';

export const DEVICE_BLUEPRINTS = [heatPump];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);
