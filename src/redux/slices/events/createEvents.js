import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import apiClient from '../../../api/apiClient';
import {normalizeResult} from '../../../api/normalize';
import {PLAN_ERRORS} from '../../../api/endpoints';
import Toast from 'react-native-toast-message';

// Async thunk for registering a user (POST request)
export const createEvents = createAsyncThunk(
  'event/create',
  async (
    {
      name,
      description,
      event_type,
      event_date,
      event_address,
      event_organiser,
      state,
    },
    thunkAPI,
  ) => {
    try {
      console.log(
        'params inside api',
        name,
        description,
        event_type,
        event_date,
        event_address,
        event_organiser,
        state,
      );
      const redux_state = thunkAPI.getState();
      const partner_id = redux_state.homeData?.data?.result?.data?.partner?.id;

      const response = await apiClient.post('api/events/create', {
        params: {
          partner_id,
          name,
          description,
          event_type,
          event_date,
          event_address,
          event_organiser,
          state,
        },
      });
      console.log('Response Data:', response);
      const {ok, message, errorCode} = normalizeResult(response?.result);
      if (ok) {
        Toast.show({
          type: 'success',
          text1: response?.result?.message,
        });
        return response
      } else if (!PLAN_ERRORS.has(errorCode)) {
        // plan refusals are shown by the global upgrade prompt
        Toast.show({
          type: 'error',
          text1: message || 'Something went wrong. Please try again.',
        });
        return response
      }
      // return response;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

const createEventSlice = createSlice({
  name: 'createEvent',
  initialState: {
    data: null,
    loading: false,
    error: null,
  },
  extraReducers: builder => {
    builder
      .addCase(createEvents.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createEvents.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(createEvents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default createEventSlice.reducer;
