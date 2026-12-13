import { test } from 'node:test';
import assert from 'node:assert/strict';
import { login, parseUnit, readUnits, WaterFurnaceError } from '../src/waterfurnace.js';

const okLogin = async () => ({
  headers: { getSetCookie: () => ['sessionid=abc123; Path=/; HttpOnly'], get: () => null },
});

// A scripted WebSocket: `script` maps a command to its reply.
function fakeSocket(script) {
  return class FakeSocket extends EventTarget {
    static instances = [];
    constructor() {
      super();
      this.closed = false;
      this.sent = [];
      FakeSocket.instances.push(this);
      queueMicrotask(() => this.dispatchEvent(new Event('open')));
    }
    send(raw) {
      const payload = JSON.parse(raw);
      this.sent.push(payload);
      const reply = script(payload);
      if (reply !== undefined) {
        queueMicrotask(() =>
          this.dispatchEvent(
            new MessageEvent('message', { data: JSON.stringify({ tid: payload.tid, ...reply }) }),
          ),
        );
      }
    }
    close() {
      this.closed = true;
    }
  };
}

const credentials = { email: 'a@b.c', password: 'secret' };

test('login returns the session id from the cookie', async () => {
  assert.equal(await login(credentials, okLogin), 'abc123');
});

test('login without a cookie is a credentials error', async () => {
  const refused = async () => ({ headers: { getSetCookie: () => [], get: () => null } });
  await assert.rejects(login(credentials, refused), { code: 'credentials' });
  await assert.rejects(login({ email: '', password: '' }, refused), { code: 'credentials' });
});

test('login network failure is a network error', async () => {
  const down = async () => {
    throw new Error('ECONNRESET');
  };
  await assert.rejects(login(credentials, down), (err) => {
    assert.ok(err instanceof WaterFurnaceError);
    assert.equal(err.code, 'network');
    assert.ok(!err.message.includes('secret'), 'the password never reaches an error');
    return true;
  });
});

test('parseUnit converts registers and keeps missing ones as null', () => {
  const unit = parseUnit(7, 'Home', {
    tstatroomtemp: 68.5,
    tstatrelativehumidity: '45',
    totalunitpower: 1200,
    modeofoperation: ' Heating Stage 1 ',
    fanpower: '',
  });
  assert.equal(unit.id, '7');
  assert.equal(unit.values.roomTemperature, 68.5);
  assert.equal(unit.values.humidity, 45);
  assert.equal(unit.values.totalPower, 1200);
  assert.equal(unit.values.fanPower, null);
  assert.equal(unit.values.mode, 'Heating Stage 1');
  assert.equal(unit.values.leavingAir, null);
});

test('readUnits lists the gateways and reads each one', async () => {
  const WebSocketImpl = fakeSocket((p) =>
    p.cmd === 'login'
      ? { locations: [{ description: 'House', gateways: [{ gwid: 'G1', description: 'Unit 1' }] }] }
      : { tstatroomtemp: 70, modeofoperation: 'Standby' },
  );
  const units = await readUnits(credentials, { fetchImpl: okLogin, WebSocketImpl });
  assert.equal(units.length, 1);
  assert.equal(units[0].id, 'G1');
  assert.equal(units[0].name, 'Unit 1');
  assert.equal(units[0].values.roomTemperature, 70);
  const [socket] = WebSocketImpl.instances;
  assert.equal(socket.sent[0].sessionid, 'abc123');
  assert.equal(socket.sent[1].awlid, 'G1');
  assert.ok(socket.closed, 'the socket is closed after the cycle');
});

test('a refused login on the socket rejects, and still closes it', async () => {
  const WebSocketImpl = fakeSocket(() => ({ err: 'bad session' }));
  await assert.rejects(readUnits(credentials, { fetchImpl: okLogin, WebSocketImpl }), {
    code: 'protocol',
  });
  assert.ok(WebSocketImpl.instances[0].closed);
});
