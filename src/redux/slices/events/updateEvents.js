import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import apiClient from '../../../api/apiClient';

// Async thunk for registering a user (POST request)
export const updateEvents = createAsyncThunk(
  'event/update',
  async (
    {
      event_id,  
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
        event_id,
        name,
        description,
        event_type,
        event_date,
        event_address,
        event_organiser,
        state,
      );
      // Send only what is set: empty values are ignored by the server anyway,
      // and `state` must not be sent from the edit form (it would reset a
      // confirmed event to draft). The user comes from the login token.
      const fields = {
        name,
        description,
        event_type,
        event_date,
        event_address,
        event_organiser,
        state,
      };
      const params = Object.fromEntries(
        Object.entries(fields).filter(([, v]) => v !== undefined && v !== null && v !== ''),
      );
      const response = await apiClient.post(`api/events/update/${event_id}`, {params});
      console.log('Response Data:', response);
      
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message,
      );
    }
  },
);

const updateEventsSlice = createSlice({
  name: 'updateEvents',
  initialState: {
    data: null,
    loading: false,
    error: null,
  },
   reducers: {
    resetUpdateEvents: (state) => {
      state.data = null;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(updateEvents.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateEvents.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(updateEvents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});


export const { resetUpdateEvents } = updateEventsSlice.actions;

export default updateEventsSlice.reducer;
