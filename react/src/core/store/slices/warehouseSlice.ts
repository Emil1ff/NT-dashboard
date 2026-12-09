import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  UpdateWarehouseRequest,
  Warehouse,
  WarehouseDataResponse,
  WarehouseInput,
  WarehouseTransfer
} from '@services/api/warehouse/warehouseTypes';

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface WarehouseState {
  warehouses: Warehouse[];
  transfers: WarehouseTransfer[];
  formOpen: boolean;
  formWarehouseId: number | null;
  deleteWarehouseId: number | null;
  listRevision: number;
  listStatus: RequestStatus;
  saveStatus: RequestStatus;
  actionStatus: RequestStatus;
  error: string | null;
}

const initialState: WarehouseState = {
  warehouses: [],
  transfers: [],
  formOpen: false,
  formWarehouseId: null,
  deleteWarehouseId: null,
  listRevision: 0,
  listStatus: 'idle',
  saveStatus: 'idle',
  actionStatus: 'idle',
  error: null
};

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Unexpected warehouse error';
}

export const fetchWarehouseData = createAsyncThunk<
  WarehouseDataResponse,
  void,
  { rejectValue: string }
>('warehouse/fetch', async (_, { rejectWithValue }) => {
  try {
    const { getWarehouseData } = await import('@services/api/warehouse/warehouseApi');
    const response = await getWarehouseData();
    return response.success ? response : rejectWithValue(response.message);
  } catch (error) {
    return rejectWithValue(message(error));
  }
});

export const createWarehouse = createAsyncThunk<Warehouse, WarehouseInput, { rejectValue: string }>(
  'warehouse/create',
  async (values, { rejectWithValue }) => {
    try {
      const api = await import('@services/api/warehouse/warehouseApi');
      const response = await api.createWarehouse(values);
      return response.success && response.warehouse
        ? response.warehouse
        : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(message(error));
    }
  }
);

export const updateWarehouse = createAsyncThunk<
  Warehouse,
  UpdateWarehouseRequest,
  { rejectValue: string }
>('warehouse/update', async (request, { rejectWithValue }) => {
  try {
    const api = await import('@services/api/warehouse/warehouseApi');
    const response = await api.updateWarehouse(request);
    return response.success && response.warehouse
      ? response.warehouse
      : rejectWithValue(response.message);
  } catch (error) {
    return rejectWithValue(message(error));
  }
});

export const deleteWarehouse = createAsyncThunk<number, number, { rejectValue: string }>(
  'warehouse/delete',
  async (id, { rejectWithValue }) => {
    try {
      const api = await import('@services/api/warehouse/warehouseApi');
      const response = await api.deleteWarehouse(id);
      return response.success ? response.id : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(message(error));
    }
  }
);

const warehouseSlice = createSlice({
  name: 'warehouse',
  initialState,
  reducers: {
    hydrateWarehouseData(state, action: PayloadAction<WarehouseDataResponse>) {
      state.warehouses = action.payload.warehouses;
      state.transfers = action.payload.transfers;
      state.listStatus = 'succeeded';
    },
    openWarehouseCreate(state) {
      state.formOpen = true;
      state.formWarehouseId = null;
    },
    openWarehouseEdit(state, action: PayloadAction<number>) {
      state.formOpen = true;
      state.formWarehouseId = action.payload;
    },
    closeWarehouseForm(state) {
      state.formOpen = false;
      state.formWarehouseId = null;
      state.saveStatus = 'idle';
    },
    openWarehouseDelete(state, action: PayloadAction<number>) {
      state.deleteWarehouseId = action.payload;
    },
    closeWarehouseDelete(state) {
      state.deleteWarehouseId = null;
      state.actionStatus = 'idle';
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWarehouseData.pending, (state) => {
        state.listStatus = 'loading';
      })
      .addCase(fetchWarehouseData.fulfilled, (state, action) => {
        state.warehouses = action.payload.warehouses;
        state.transfers = action.payload.transfers;
        state.listStatus = 'succeeded';
      })
      .addCase(fetchWarehouseData.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(createWarehouse.pending, (state) => {
        state.saveStatus = 'loading';
      })
      .addCase(createWarehouse.fulfilled, (state, action) => {
        state.listRevision += 1;
        if (action.payload.isMain) state.warehouses.forEach((item) => (item.isMain = false));
        state.warehouses.unshift(action.payload);
        state.saveStatus = 'succeeded';
        state.formOpen = false;
      })
      .addCase(createWarehouse.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(updateWarehouse.pending, (state) => {
        state.saveStatus = 'loading';
      })
      .addCase(updateWarehouse.fulfilled, (state, action) => {
        state.listRevision += 1;
        if (action.payload.isMain) {
          state.warehouses.forEach((item) => {
            if (item.id !== action.payload.id) item.isMain = false;
          });
        }
        const index = state.warehouses.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) state.warehouses[index] = action.payload;
        state.saveStatus = 'succeeded';
        state.formOpen = false;
        state.formWarehouseId = null;
      })
      .addCase(updateWarehouse.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(deleteWarehouse.pending, (state) => {
        state.actionStatus = 'loading';
      })
      .addCase(deleteWarehouse.fulfilled, (state, action) => {
        state.listRevision += 1;
        state.warehouses = state.warehouses.filter((item) => item.id !== action.payload);
        state.actionStatus = 'succeeded';
        state.deleteWarehouseId = null;
      })
      .addCase(deleteWarehouse.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload ?? null;
      });
  },
  selectors: {
    selectWarehouseListRevision: (state) => state.listRevision,
    selectWarehouses: (state) => state.warehouses,
    selectWarehouseTransfers: (state) => state.transfers,
    selectWarehouseFormOpen: (state) => state.formOpen,
    selectWarehouseFormRecord: (state) =>
      state.warehouses.find((item) => item.id === state.formWarehouseId) ?? null,
    selectWarehouseDeleteRecord: (state) =>
      state.warehouses.find((item) => item.id === state.deleteWarehouseId) ?? null,
    selectWarehouseListStatus: (state) => state.listStatus,
    selectWarehouseSaveStatus: (state) => state.saveStatus,
    selectWarehouseActionStatus: (state) => state.actionStatus,
    selectWarehouseError: (state) => state.error
  }
});

export const warehouseReducer = warehouseSlice.reducer;
export const {
  closeWarehouseDelete,
  closeWarehouseForm,
  hydrateWarehouseData,
  openWarehouseCreate,
  openWarehouseDelete,
  openWarehouseEdit
} = warehouseSlice.actions;
export const {
  selectWarehouseActionStatus,
  selectWarehouseError,
  selectWarehouseDeleteRecord,
  selectWarehouseFormOpen,
  selectWarehouseFormRecord,
  selectWarehouseListStatus,
  selectWarehouseSaveStatus,
  selectWarehouses,
  selectWarehouseTransfers
} = warehouseSlice.selectors;
export const { selectWarehouseListRevision } = warehouseSlice.selectors;
