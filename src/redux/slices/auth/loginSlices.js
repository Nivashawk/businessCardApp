import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {rpc} from '../../../api/apiClient';
import {ENDPOINTS} from '../../../api/endpoints';
import {saveTokens} from '../../../api/tokenStorage';
import {getDeviceFields} from '../../../api/device';
import {isOTPVerified, purpose} from './sendOTPSlices';
import {signedIn} from './sessionSlice';

export const NEXT_ACTION = {
  LOGIN_SUCCESS: 'login_success',
  PROCEED_REGISTRATION: 'proceed_registration',
  BLOCKED_INACTIVE: 'blocked_inactive',
  BLOCKED_DELETED: 'blocked_deleted',
};

/**
 * Checks the e-mail OTP (/api/user/verify).
 * Resolves with `{result}`; `result.next_action` tells the screen what to do:
 *  - login_success: tokens are stored and the session is signed in
 *  - proceed_registration: continue to Signup with `result.registration_token`
 * Rejects with the server message for wrong codes and blocked accounts
 * (`blocked_inactive` / `blocked_deleted` are passed in the rejection).
 */
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({email, otp, token}, thunkAPI) => {
    try {
      const result = await rpc(ENDPOINTS.USER_VERIFY, {
        email: email.trim().toLowerCase(),
        otp,
        token,
        ...(await getDeviceFields()),
      });

      if (result?.status !== 'success') {
        return thunkAPI.rejectWithValue({
          message: result?.message || 'Login failed',
          nextAction: result?.next_action || null,
        });
      }

      if (result.next_action === NEXT_ACTION.LOGIN_SUCCESS) {
        await saveTokens(result, result.partner_id);
        thunkAPI.dispatch(purpose('Login'));
        thunkAPI.dispatch(isOTPVerified(true));
        thunkAPI.dispatch(signedIn({partnerId: result.partner_id}));
      }

      return {result};
    } catch (error) {
      return thunkAPI.rejectWithValue({
        message: error.message || 'Login failed',
        nextAction: null,
      });
    }
  },
);

const loginSlice = createSlice({
  name: 'login',
  initialState: {
    data: null,
    loading: false,
    error: null,
    isLoggedIn: false,
  },
  reducers: {
    resetLoginState: state => {
      state.data = null;
      state.loading = false;
      state.error = null;
      state.isLoggedIn = false;
    },
    logout: state => {
      state.data = null;
      state.error = null;
      state.isLoggedIn = false;
    },
    setLoginStatus: (state, action) => {
      state.isLoggedIn = action.payload;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loginUser.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
        state.isLoggedIn =
          action.payload?.result?.next_action === NEXT_ACTION.LOGIN_SUCCESS;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Login failed';
        state.isLoggedIn = false;
        state.data = null;
      });
  },
});

export const {resetLoginState, logout, setLoginStatus} = loginSlice.actions;
export default loginSlice.reducer;
