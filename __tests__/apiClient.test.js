let mockTokens;
jest.mock('../src/api/tokenStorage', () => ({
  getTokens: jest.fn(async () => mockTokens),
  saveTokens: jest.fn(async r => {
    mockTokens = {accessToken: r.access_token, refreshToken: r.refresh_token, accessExpiresAt: Date.now() + 1e6};
  }),
  clearTokens: jest.fn(async () => {
    mockTokens = null;
  }),
}));

jest.mock('../src/api/device', () => ({
  getFcmToken: jest.fn(async () => ''),
}));

const {rpc} = require('../src/api/apiClient');
const {on} = require('../src/api/sessionEvents');

const reply = result => ({ok: true, status: 200, json: async () => ({jsonrpc: '2.0', result})});

describe('rpc', () => {
  let refreshCalls;
  let refreshOk;

  beforeEach(() => {
    mockTokens = {accessToken: 'A1', refreshToken: 'R1', accessExpiresAt: Date.now() + 1e6};
    refreshCalls = 0;
    refreshOk = true;
    global.fetch = jest.fn(async (url, opt) => {
      const auth = opt.headers.Authorization;
      if (url.endsWith('api/auth/refresh')) {
        refreshCalls += 1;
        await new Promise(r => setTimeout(r, 10));
        return reply(
          refreshOk
            ? {status: 'success', access_token: 'A2', refresh_token: 'R2', expires_in: 3600}
            : {status: 'error', success: false, error_code: 'token_invalid'},
        );
      }
      if (url.endsWith('api/countries')) {
        return reply({status: 'success', auth: auth || null});
      }
      return reply(
        auth === 'Bearer A2'
          ? {status: 'success', data: 'ok'}
          : {status: 'error', success: false, error_code: 'token_expired'},
      );
    });
  });

  test('parallel expired calls refresh once and retry', async () => {
    const results = await Promise.all([rpc('api/home'), rpc('api/points'), rpc('api/orders')]);
    expect(results.map(r => r.data)).toEqual(['ok', 'ok', 'ok']);
    expect(refreshCalls).toBe(1);
    expect(mockTokens.accessToken).toBe('A2');
  });

  test('public routes send no Authorization header', async () => {
    expect((await rpc('api/countries')).auth).toBeNull();
  });

  test('failed refresh ends the session', async () => {
    refreshOk = false;
    const ended = jest.fn();
    const off = on('sessionEnded', ended);
    const result = await rpc('api/home');
    off();
    expect(result.error_code).toBe('token_expired');
    expect(ended).toHaveBeenCalledTimes(1);
    expect(mockTokens).toBeNull();
  });

  test('JSON-RPC server errors never leak the traceback', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({error: {message: 'Odoo Server Error', data: {debug: 'Traceback'}}}),
    }));
    await expect(rpc('api/home')).rejects.toMatchObject({errorCode: 'server_error'});
  });
});
