import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import apiClient from '../../../api/apiClient';
import {normalizeResult} from '../../../api/normalize';
import {PLAN_ERRORS} from '../../../api/endpoints';
import Toast from 'react-native-toast-message';

// Async thunk for registering a user (POST request)
export const deleteEvent = createAsyncThunk(
  'event/get',
  async ({event_id}, thunkAPI) => {
    try {
      const state = thunkAPI.getState();
      const partner_id = state.homeData?.data?.result?.data?.partner?.id;
      const response = await apiClient.post(`api/events/delete/${event_id}`, {
        params: {
          partner_id: partner_id,
        },
      });
      console.log('Response Data:', response);
      const {ok, message, errorCode} = normalizeResult(response?.result);
      if (ok) {
        Toast.show({
          type: 'success',
          text1: response?.result?.message,
        });
      } else if (!PLAN_ERRORS.has(errorCode)) {
        // plan refusals are shown by the global upgrade prompt
        Toast.show({
          type: 'error',
          text1: message || 'Something went wrong. Please try again.',
        });
      }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

const deleteEventSlice = createSlice({
  name: 'getEvent',
  initialState: {
    data: null,
    loading: false,
    error: null,
  },
  extraReducers: builder => {
    builder
      .addCase(getEvent.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getEvent.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(getEvent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default deleteEventSlice.reducer;
