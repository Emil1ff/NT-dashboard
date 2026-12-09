import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  Supplier,
  SupplierInput,
  SuppliersResponse,
  UpdateSupplierRequest
} from '@services/api/supplier/supplierTypes';

type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface SupplierState {
  items: Supplier[];
  formOpen: boolean;
  formSupplierId: number | null;
  importOpen: boolean;
  deleteSupplierId: number | null;
  listRevision: number;
  listStatus: RequestStatus;
  saveStatus: RequestStatus;
  actionStatus: RequestStatus;
  error: string | null;
}

const initialState: SupplierState = {
  items: [],
  formOpen: false,
  formSupplierId: null,
  importOpen: false,
  deleteSupplierId: null,
  listRevision: 0,
  listStatus: 'idle',
  saveStatus: 'idle',
  actionStatus: 'idle',
  error: null
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unexpected supplier error';
}

export const fetchSuppliers = createAsyncThunk<SuppliersResponse, void, { rejectValue: string }>(
  'supplier/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { getSuppliers } = await import('@services/api/supplier/supplierApi');
      const response = await getSuppliers();
      return response.success ? response : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  }
);

export const createSupplier = createAsyncThunk<Supplier, SupplierInput, { rejectValue: string }>(
  'supplier/create',
  async (values, { rejectWithValue }) => {
    try {
      const api = await import('@services/api/supplier/supplierApi');
      const response = await api.createSupplier(values);
      return response.success && response.supplier
        ? response.supplier
        : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  }
);

export const updateSupplier = createAsyncThunk<
  Supplier,
  UpdateSupplierRequest,
  { rejectValue: string }
>('supplier/update', async (request, { rejectWithValue }) => {
  try {
    const api = await import('@services/api/supplier/supplierApi');
    const response = await api.updateSupplier(request);
    return response.success && response.supplier
      ? response.supplier
      : rejectWithValue(response.message);
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

export const importSuppliers = createAsyncThunk<
  SuppliersResponse,
  SupplierInput[],
  { rejectValue: string }
>('supplier/import', async (values, { rejectWithValue }) => {
  try {
    const api = await import('@services/api/supplier/supplierApi');
    const response = await api.importSuppliers(values);
    return response.success ? response : rejectWithValue(response.message);
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

export const deleteSupplier = createAsyncThunk<number, number, { rejectValue: string }>(
  'supplier/delete',
  async (id, { rejectWithValue }) => {
    try {
      const api = await import('@services/api/supplier/supplierApi');
      const response = await api.deleteSupplier(id);
      return response.success ? response.id : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  }
);

const supplierSlice = createSlice({
  name: 'supplier',
  initialState,
  reducers: {
    hydrateSuppliers(state, action: PayloadAction<SuppliersResponse>) {
      state.items = action.payload.suppliers;
      state.listStatus = 'succeeded';
    },
    openSupplierCreate(state) {
      state.formOpen = true;
      state.formSupplierId = null;
    },
    openSupplierEdit(state, action: PayloadAction<number>) {
      state.formOpen = true;
      state.formSupplierId = action.payload;
    },
    closeSupplierForm(state) {
      state.formOpen = false;
      state.formSupplierId = null;
      state.saveStatus = 'idle';
    },
    openSupplierImport(state) {
      state.importOpen = true;
    },
    closeSupplierImport(state) {
      state.importOpen = false;
      state.actionStatus = 'idle';
    },
    openSupplierDelete(state, action: PayloadAction<number>) {
      state.deleteSupplierId = action.payload;
    },
    closeSupplierDelete(state) {
      state.deleteSupplierId = null;
      state.actionStatus = 'idle';
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSuppliers.pending, (state) => {
        state.listStatus = 'loading';
      })
      .addCase(fetchSuppliers.fulfilled, (state, action) => {
        state.items = action.payload.suppliers;
        state.listStatus = 'succeeded';
      })
      .addCase(fetchSuppliers.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(createSupplier.pending, (state) => {
        state.saveStatus = 'loading';
      })
      .addCase(createSupplier.fulfilled, (state, action) => {
        state.listRevision += 1;
        state.items.unshift(action.payload);
        state.saveStatus = 'succeeded';
        state.formOpen = false;
      })
      .addCase(createSupplier.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(updateSupplier.pending, (state) => {
        state.saveStatus = 'loading';
      })
      .addCase(updateSupplier.fulfilled, (state, action) => {
        state.listRevision += 1;
        const index = state.items.findIndex((supplier) => supplier.id === action.payload.id);
        if (index !== -1) state.items[index] = action.payload;
        state.saveStatus = 'succeeded';
        state.formOpen = false;
        state.formSupplierId = null;
      })
      .addCase(updateSupplier.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(importSuppliers.pending, (state) => {
        state.actionStatus = 'loading';
      })
      .addCase(importSuppliers.fulfilled, (state, action) => {
        state.listRevision += 1;
        state.items = action.payload.suppliers;
        state.actionStatus = 'succeeded';
        state.importOpen = false;
      })
      .addCase(importSuppliers.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(deleteSupplier.pending, (state) => {
        state.actionStatus = 'loading';
      })
      .addCase(deleteSupplier.fulfilled, (state, action) => {
        state.listRevision += 1;
        state.items = state.items.filter((supplier) => supplier.id !== action.payload);
        state.actionStatus = 'succeeded';
        state.deleteSupplierId = null;
      })
      .addCase(deleteSupplier.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload ?? null;
      });
  },
  selectors: {
    selectSupplierListRevision: (state) => state.listRevision,
    selectSuppliers: (state) => state.items,
    selectSupplierFormOpen: (state) => state.formOpen,
    selectSupplierFormRecord: (state) =>
      state.items.find((supplier) => supplier.id === state.formSupplierId) ?? null,
    selectSupplierImportOpen: (state) => state.importOpen,
    selectSupplierDeleteRecord: (state) =>
      state.items.find((supplier) => supplier.id === state.deleteSupplierId) ?? null,
    selectSupplierListStatus: (state) => state.listStatus,
    selectSupplierSaveStatus: (state) => state.saveStatus,
    selectSupplierActionStatus: (state) => state.actionStatus,
    selectSupplierError: (state) => state.error
  }
});

export const supplierReducer = supplierSlice.reducer;
export const {
  closeSupplierDelete,
  closeSupplierForm,
  closeSupplierImport,
  hydrateSuppliers,
  openSupplierCreate,
  openSupplierDelete,
  openSupplierEdit,
  openSupplierImport
} = supplierSlice.actions;
export const {
  selectSupplierActionStatus,
  selectSupplierError,
  selectSupplierDeleteRecord,
  selectSupplierFormOpen,
  selectSupplierFormRecord,
  selectSupplierImportOpen,
  selectSupplierListStatus,
  selectSupplierSaveStatus,
  selectSuppliers
} = supplierSlice.selectors;
export const { selectSupplierListRevision } = supplierSlice.selectors;
