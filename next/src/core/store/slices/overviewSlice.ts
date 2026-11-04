import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@core/store/store';
import type { OverviewData } from '@services/api/overview/overviewTypes';

interface OverviewState {
  data: OverviewData | null;
  status: 'idle' | 'ready';
}

const initialState: OverviewState = {
  data: null,
  status: 'idle'
};

const overviewSlice = createSlice({
  name: 'overview',
  initialState,
  reducers: {
    hydrateOverview(state, action: PayloadAction<OverviewData>) {
      state.data = action.payload;
      state.status = 'ready';
    }
  }
});

export const { hydrateOverview } = overviewSlice.actions;
export const overviewReducer = overviewSlice.reducer;

export const selectOverviewData = (state: RootState) => state.overview.data;
export const selectOverviewStatus = (state: RootState) => state.overview.status;
