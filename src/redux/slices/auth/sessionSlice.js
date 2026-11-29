// Login session of this device (Version 2 login tokens).
// status: 'loading' (checking storage) | 'signedOut' | 'signedIn'

import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {rpc} from '../../../api/apiClient';
import {ENDPOINTS} from '../../../api/endpoints';
import {thumpsApi} from '../../../api/thumpsApi';
import {
  hasSession,
  getPartnerId,
  clearTokens,
} from '../../../api/tokenStorage';

export const RESET_STORE = 'app/resetStore';

export const bootstrapSession = createAsyncThunk('session/bootstrap', async () => {
  const signedIn = await hasSession();
  if (!signedIn) {
    // drop anything left by the Version 1 app (bot session, partner_id only)
    await clearTokens();
    return {signedIn: false, partnerId: null};
  }
  return {signedIn: true, partnerId: await getPartnerId()};
});

/**
 * Ends the login on the server (this device, or all devices), then locally.
 * Local sign-out happens even when the server call fails (offline).
 */
export const signOut = createAsyncThunk(
  'session/signOut',
  async ({allDevices = false} = {}, {dispatch}) => {
    try {
      await rpc(ENDPOINTS.LOGOUT, allDevices ? {all_devices: true} : {});
    } catch (e) {
      // ignore: the token is dropped locally below
    }
    await clearTokens();
    dispatch(thumpsApi.util.resetApiState());
    dispatch({type: RESET_STORE});
    return true;
  },
);

/** Used when the server already ended the login (deactivate, delete, revoked token). */
export const sessionEnded = createAsyncThunk(
  'session/ended',
  async (_, {dispatch}) => {
    await clearTokens();
    dispatch(thumpsApi.util.resetApiState());
    dispatch({type: RESET_STORE});
    return true;
  },
);

const sessionSlice = createSlice({
  name: 'session',
  initialState: {status: 'loading', partnerId: null},
  reducers: {
    signedIn: (state, action) => {
      state.status = 'signedIn';
      state.partnerId = action.payload?.partnerId ?? state.partnerId;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(bootstrapSession.fulfilled, (state, action) => {
        state.status = action.payload.signedIn ? 'signedIn' : 'signedOut';
        state.partnerId = action.payload.partnerId;
      })
      .addCase(bootstrapSession.rejected, state => {
        state.status = 'signedOut';
      })
      .addCase(RESET_STORE, () => ({status: 'signedOut', partnerId: null}));
  },
});

export const {signedIn} = sessionSlice.actions;
export const selectIsSignedIn = state => state.session.status === 'signedIn';
export default sessionSlice.reducer;
