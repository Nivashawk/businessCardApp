import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import apiClient from '../../../api/apiClient';
import {ENDPOINTS} from '../../../api/endpoints';
import {normalizeResult} from '../../../api/normalize';

// /api/share/log sources (API_REFERENCE §2.6). Deep links from an NFC card tap
// carry source=nfc_card, which the server would store as "app": map it to "nfc".
const SOURCE_MAP = {nfc_card: 'nfc', nfc: 'nfc', qr: 'qr', web: 'web', link: 'link', app: 'app'};

export const saveBusiness = createAsyncThunk(
  'business/saveBusiness',
  async ({sharedBy, businessId, eventId, source}, thunkAPI) => {
    try {
      // shared_to_id (the receiver) is taken from the login token by the server
      const params = {
        shared_by_id: Number(sharedBy) || sharedBy,
        business_id: Number(businessId) || businessId,
        scan_type: 'user',
        source: SOURCE_MAP[source] || 'app',
      };
      if (eventId) {
        params.event_id = Number(eventId) || eventId;
      }
      const response = await apiClient.post(ENDPOINTS.SHARE_LOG, {params});
      const {ok, message} = normalizeResult(response.result);
      if (!ok) {
        return thunkAPI.rejectWithValue(message || 'Could not save this business.');
      }
      return response;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

const saveBusinessSlice = createSlice({
  name: 'saveBusiness',
  initialState: {
    data: null,
    headers: null,
    sessionID: null,
    loading: false,
    error: null,
  },
  extraReducers: builder => {
    builder
      .addCase(saveBusiness.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(saveBusiness.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(saveBusiness.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default saveBusinessSlice.reducer;
