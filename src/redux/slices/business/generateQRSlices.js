import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import apiClient from '../../../api/apiClient';

export const getBusinessQR = createAsyncThunk(
  'business/sharePreview',
  async ({business_id, event_id, source}, thunkAPI) => {
    try {
      // shared_by_id (the caller) is taken from the login token by the server
      const params = {business_id};
      if (event_id) {
        params.event_id = event_id;
      }
      if (source) {
        params.source = source;
      }
      const response = await apiClient.post('api/business/share-preview', {params});
      return response;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

const getBusinessQRSlice = createSlice({
  name: 'getBusinessQR',
  initialState: {
    data: null,
    headers: null,
    sessionID: null,
    loading: false,
    error: null,
  },
   reducers: {
    resetQRData: (state) => {
      state.data = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(getBusinessQR.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getBusinessQR.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(getBusinessQR.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { resetQRData } = getBusinessQRSlice.actions;
export default getBusinessQRSlice.reducer;
