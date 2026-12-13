// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. Defaults MUST mirror the manifest defaults.
// -----------------------------------------------------------------------------

export const MIN_POLL_FREQUENCY = 60;
export const MAX_POLL_FREQUENCY = 3600;

export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  // Seconds between two reads of the WaterFurnace cloud. Gladys polls at most
  // once a minute: slower intervals are applied by skipping polls.
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    email: String(raw.email ?? DEFAULT_CONFIG.email).trim(),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    poll_frequency: Number.isFinite(poll)
      ? Math.min(MAX_POLL_FREQUENCY, Math.max(MIN_POLL_FREQUENCY, poll))
      : DEFAULT_CONFIG.poll_frequency,
  };
}
