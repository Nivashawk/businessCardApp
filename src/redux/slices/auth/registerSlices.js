import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {rpc} from '../../../api/apiClient';
import {ENDPOINTS} from '../../../api/endpoints';
import {saveTokens} from '../../../api/tokenStorage';
import {getDeviceFields} from '../../../api/device';
import {isOTPVerified, purpose} from './sendOTPSlices';
import {signedIn} from './sessionSlice';

/**
 * Creates the account (/api/user/register) with the registration token from
 * /api/user/verify (valid 15 minutes) and signs the user in.
 * `mobile` is optional since Phase 7; it is stored unverified.
 */
export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (
    {name, email, registration_token, mobile, country_code, referral_code},
    thunkAPI,
  ) => {
    try {
      const params = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        registration_token,
        country_code: country_code || 'IN',
        ...(await getDeviceFields()),
      };
      if (mobile) {
        params.mobile = mobile;
      }
      if (referral_code) {
        params.referral_code = referral_code.trim().toUpperCase();
      }

      const result = await rpc(ENDPOINTS.USER_REGISTER, params);

      if (result?.status !== 'success') {
        return thunkAPI.rejectWithValue(result?.message || 'Registration failed');
      }

      await saveTokens(result, result.partner_id);
      thunkAPI.dispatch(purpose('Register'));
      thunkAPI.dispatch(isOTPVerified(true));
      thunkAPI.dispatch(signedIn({partnerId: result.partner_id}));
      return {result};
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message || 'Registration failed');
    }
  },
);

const registerSlice = createSlice({
  name: 'register',
  initialState: {
    data: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearRegisterState: state => {
      state.data = null;
      state.error = null;
      state.loading = false;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(registerUser.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.data = null;
      });
  },
});

export const {clearRegisterState} = registerSlice.actions;
export default registerSlice.reducer;
