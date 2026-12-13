// -----------------------------------------------------------------------------
// WaterFurnace cloud client (Symphony / AWL), the service the Home Assistant
// `waterfurnace` integration uses.
//
//   1. HTTPS login on the Symphony site: the reply sets a `sessionid` cookie;
//   2. WebSocket to the AWL proxy: authenticate with that session id, which
//      lists the locations and their gateways (`gwid`);
//   3. one `read` request per gateway, asking for a list of registers.
//
// A connection lasts one refresh cycle (a few seconds every few minutes): no
// socket to keep alive, no stale session to recover. The HTTP and WebSocket
// implementations are injectable so tests never touch the network. Never log
// the password or the session id.
// -----------------------------------------------------------------------------

export const LOGIN_URL = 'https://symphony.mywaterfurnace.com/account/login';
export const WEBSOCKET_URL = 'wss://awlclientproxy.mywaterfurnace.com/';
const TIMEOUT_MS = 15_000;

// Register names asked to the unit.
export const REGISTERS = {
  roomTemperature: 'tstatroomtemp',
  humidity: 'tstatrelativehumidity',
  heatingSetpoint: 'tstatheatingsetpoint',
  coolingSetpoint: 'tstatcoolingsetpoint',
  enteringWater: 'enteringwatertemp',
  leavingWater: 'leavingwatertemp',
  leavingAir: 'leavingairtemp',
  totalPower: 'totalunitpower',
  compressorPower: 'compressorpower',
  fanPower: 'fanpower',
  auxPower: 'auxpower',
  loopPumpPower: 'looppumppower',
  mode: 'modeofoperation',
};

export class WaterFurnaceError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'WaterFurnaceError';
    this.code = code; // 'credentials' | 'network' | 'protocol'
  }
}

function extractSessionId(response) {
  const cookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie') ?? ''];
  for (const cookie of cookies) {
    const match = /(?:^|[\s,;])sessionid=([^;,\s]+)/i.exec(cookie);
    if (match) {
      return match[1];
    }
  }
  return null;
}

/** Log in over HTTPS and return the session id. */
export async function login({ email, password }, fetchImpl = fetch) {
  if (!email || !password) {
    throw new WaterFurnaceError('credentials', 'Email and password are required');
  }
  let response;
  try {
    response = await fetchImpl(LOGIN_URL, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ emailaddress: email, password, op: 'login' }).toString(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new WaterFurnaceError('network', `Login request failed: ${err.message}`);
  }
  const sessionId = extractSessionId(response);
  if (!sessionId) {
    throw new WaterFurnaceError('credentials', 'Login refused: check the email and password');
  }
  return sessionId;
}

/** Open the WebSocket and wait for it to be ready. */
function openSocket(WebSocketImpl) {
  return new Promise((resolve, reject) => {
    let ws;
    try {
      ws = new WebSocketImpl(WEBSOCKET_URL);
    } catch (err) {
      reject(new WaterFurnaceError('network', `WebSocket failed: ${err.message}`));
      return;
    }
    const timer = setTimeout(() => {
      ws.close();
      reject(new WaterFurnaceError('network', 'WebSocket connection timed out'));
    }, TIMEOUT_MS);
    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve(ws);
    });
    ws.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new WaterFurnaceError('network', 'WebSocket connection failed'));
    });
  });
}

/** Send a request and resolve the reply carrying the same transaction id. */
function request(ws, payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new WaterFurnaceError('network', `No answer to "${payload.cmd}"`));
    }, TIMEOUT_MS);
    const onMessage = (event) => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (message.tid !== payload.tid) {
        return;
      }
      cleanup();
      if (message.err) {
        reject(new WaterFurnaceError('protocol', `"${payload.cmd}" refused: ${message.err}`));
      } else {
        resolve(message);
      }
    };
    const onClose = () => {
      cleanup();
      reject(new WaterFurnaceError('network', 'WebSocket closed'));
    };
    function cleanup() {
      clearTimeout(timer);
      ws.removeEventListener('message', onMessage);
      ws.removeEventListener('close', onClose);
    }
    ws.addEventListener('message', onMessage);
    ws.addEventListener('close', onClose);
    ws.send(JSON.stringify(payload));
  });
}

const toNumber = (value) => {
  const number = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  return Number.isFinite(number) ? number : null;
};

/** Turn the raw registers of a gateway into the values the devices publish. */
export function parseUnit(gwid, name, registers = {}) {
  const numeric = (key) => toNumber(registers[REGISTERS[key]]);
  const mode = registers[REGISTERS.mode];
  return {
    id: String(gwid),
    name: name || String(gwid),
    values: {
      roomTemperature: numeric('roomTemperature'),
      humidity: numeric('humidity'),
      heatingSetpoint: numeric('heatingSetpoint'),
      coolingSetpoint: numeric('coolingSetpoint'),
      enteringWater: numeric('enteringWater'),
      leavingWater: numeric('leavingWater'),
      leavingAir: numeric('leavingAir'),
      totalPower: numeric('totalPower'),
      compressorPower: numeric('compressorPower'),
      fanPower: numeric('fanPower'),
      auxPower: numeric('auxPower'),
      loopPumpPower: numeric('loopPumpPower'),
      mode: typeof mode === 'string' && mode.trim() !== '' ? mode.trim() : null,
    },
  };
}

/**
 * Read every gateway of the account. Resolves
 * `[{ id, name, values } | { id, name, error }]`: a gateway that does not
 * answer is reported, it does not fail the others. Rejects with a
 * WaterFurnaceError when the account itself cannot be reached.
 */
export async function readUnits(
  { email, password },
  { fetchImpl = fetch, WebSocketImpl = globalThis.WebSocket } = {},
) {
  const sessionId = await login({ email, password }, fetchImpl);
  const ws = await openSocket(WebSocketImpl);
  let tid = 0;
  try {
    const session = await request(ws, {
      cmd: 'login',
      tid: (tid += 1),
      source: 'consumer dashboard',
      sessionid: sessionId,
    });
    const gateways = (session.locations ?? []).flatMap((location) =>
      (location.gateways ?? []).map((gateway) => ({
        id: gateway.gwid,
        name: gateway.description || location.description,
      })),
    );
    const units = [];
    for (const gateway of gateways) {
      try {
        const reply = await request(ws, {
          cmd: 'read',
          tid: (tid += 1),
          awlid: gateway.id,
          zone: 0,
          rlist: Object.values(REGISTERS),
        });
        units.push(parseUnit(gateway.id, gateway.name, reply));
      } catch (err) {
        units.push({
          id: String(gateway.id),
          name: gateway.name || String(gateway.id),
          error: err,
        });
      }
    }
    return units;
  } finally {
    ws.close();
  }
}
