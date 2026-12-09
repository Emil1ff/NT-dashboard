import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  CreateCustomerPayload,
  Customer,
  CustomerVerificationRequest,
  CustomersResponse,
  UpdateCustomerRequest
} from '@services/api/customer/customerTypes';

type CustomerRequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface CustomerState {
  items: Customer[];
  total: number;
  createDialogOpen: boolean;
  formCustomerId: number | null;
  detailCustomerId: number | null;
  deleteCustomerId: number | null;
  listRevision: number;
  listStatus: CustomerRequestStatus;
  saveStatus: CustomerRequestStatus;
  actionStatus: CustomerRequestStatus;
  error: string | null;
}

const initialState: CustomerState = {
  items: [],
  total: 0,
  createDialogOpen: false,
  formCustomerId: null,
  detailCustomerId: null,
  deleteCustomerId: null,
  listRevision: 0,
  listStatus: 'idle',
  saveStatus: 'idle',
  actionStatus: 'idle',
  error: null
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected customer error';
}

export const createCustomer = createAsyncThunk<
  Customer,
  CreateCustomerPayload,
  { rejectValue: string }
>('customer/createCustomer', async (values, { rejectWithValue }) => {
  try {
    const { createCustomer: createCustomerRequest } =
      await import('@services/api/customer/customerApi');
    const response = await createCustomerRequest(values);
    if (!response.success || !response.customer) return rejectWithValue(response.message);
    return response.customer;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateCustomer = createAsyncThunk<
  Customer,
  UpdateCustomerRequest,
  { rejectValue: string }
>('customer/updateCustomer', async (request, { rejectWithValue }) => {
  try {
    const { updateCustomer: updateCustomerRequest } =
      await import('@services/api/customer/customerApi');
    const response = await updateCustomerRequest(request);
    if (!response.success || !response.customer) return rejectWithValue(response.message);
    return response.customer;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchCustomers = createAsyncThunk<CustomersResponse, void, { rejectValue: string }>(
  'customer/fetchCustomers',
  async (_, { rejectWithValue }) => {
    try {
      const { getCustomers } = await import('@services/api/customer/customerApi');
      const response = await getCustomers();
      return response.success ? response : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const deleteCustomer = createAsyncThunk<number, number, { rejectValue: string }>(
  'customer/deleteCustomer',
  async (id, { rejectWithValue }) => {
    try {
      const { deleteCustomer: deleteCustomerRequest } =
        await import('@services/api/customer/customerApi');
      const response = await deleteCustomerRequest(id);
      return response.success ? response.id : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const setCustomerVerified = createAsyncThunk<
  Customer,
  CustomerVerificationRequest,
  { rejectValue: string }
>('customer/setCustomerVerified', async (request, { rejectWithValue }) => {
  try {
    const { setCustomerVerified: setCustomerVerifiedRequest } =
      await import('@services/api/customer/customerApi');
    const response = await setCustomerVerifiedRequest(request);
    if (!response.success || !response.customer) return rejectWithValue(response.message);
    return response.customer;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    hydrateCustomers(state, action: PayloadAction<CustomersResponse>) {
      state.items = action.payload.customers;
      state.total = action.payload.total;
      state.listStatus = 'succeeded';
      state.error = null;
    },
    openCustomerCreateDialog(state) {
      state.createDialogOpen = true;
      state.formCustomerId = null;
      state.saveStatus = 'idle';
      state.error = null;
    },
    openCustomerEditDialog(state, action: PayloadAction<number>) {
      state.createDialogOpen = true;
      state.formCustomerId = action.payload;
      state.detailCustomerId = null;
      state.saveStatus = 'idle';
      state.error = null;
    },
    closeCustomerCreateDialog(state) {
      state.createDialogOpen = false;
      state.formCustomerId = null;
      state.saveStatus = 'idle';
      state.error = null;
    },
    openCustomerDetail(state, action: PayloadAction<number>) {
      state.detailCustomerId = action.payload;
    },
    closeCustomerDetail(state) {
      state.detailCustomerId = null;
    },
    openCustomerDelete(state, action: PayloadAction<number>) {
      state.deleteCustomerId = action.payload;
      state.actionStatus = 'idle';
      state.error = null;
    },
    closeCustomerDelete(state) {
      state.deleteCustomerId = null;
      state.actionStatus = 'idle';
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state) => {
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.items = action.payload.customers;
        state.total = action.payload.total;
        state.listStatus = 'succeeded';
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(createCustomer.pending, (state) => {
        state.saveStatus = 'loading';
        state.error = null;
      })
      .addCase(createCustomer.fulfilled, (state, action) => {
        state.listRevision += 1;
        state.items.unshift(action.payload);
        state.total += 1;
        state.saveStatus = 'succeeded';
        state.createDialogOpen = false;
      })
      .addCase(createCustomer.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(updateCustomer.pending, (state) => {
        state.saveStatus = 'loading';
        state.error = null;
      })
      .addCase(updateCustomer.fulfilled, (state, action) => {
        state.listRevision += 1;
        const index = state.items.findIndex((customer) => customer.id === action.payload.id);
        if (index !== -1) state.items[index] = action.payload;
        state.saveStatus = 'succeeded';
        state.createDialogOpen = false;
        state.formCustomerId = null;
      })
      .addCase(updateCustomer.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(deleteCustomer.pending, (state) => {
        state.actionStatus = 'loading';
        state.error = null;
      })
      .addCase(deleteCustomer.fulfilled, (state, action) => {
        state.listRevision += 1;
        state.items = state.items.filter((customer) => customer.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
        state.deleteCustomerId = null;
        state.actionStatus = 'succeeded';
      })
      .addCase(deleteCustomer.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(setCustomerVerified.pending, (state) => {
        state.actionStatus = 'loading';
        state.error = null;
      })
      .addCase(setCustomerVerified.fulfilled, (state, action) => {
        state.listRevision += 1;
        const index = state.items.findIndex((customer) => customer.id === action.payload.id);
        if (index !== -1) state.items[index] = action.payload;
        state.actionStatus = 'succeeded';
      })
      .addCase(setCustomerVerified.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      });
  },
  selectors: {
    selectCustomerListRevision: (state) => state.listRevision,
    selectCustomers: (state) => state.items,
    selectCustomerTotal: (state) => state.total,
    selectCustomerCreateDialogOpen: (state) => state.createDialogOpen,
    selectCustomerFormCustomer: (state) =>
      state.items.find((customer) => customer.id === state.formCustomerId) ?? null,
    selectCustomerDetail: (state) =>
      state.items.find((customer) => customer.id === state.detailCustomerId) ?? null,
    selectCustomerDeleteId: (state) => state.deleteCustomerId,
    selectCustomerDelete: (state) =>
      state.items.find((customer) => customer.id === state.deleteCustomerId) ?? null,
    selectCustomerListStatus: (state) => state.listStatus,
    selectCustomerSaveStatus: (state) => state.saveStatus,
    selectCustomerActionStatus: (state) => state.actionStatus,
    selectCustomerError: (state) => state.error
  }
});

export const customerReducer = customerSlice.reducer;
export const {
  closeCustomerCreateDialog,
  closeCustomerDelete,
  closeCustomerDetail,
  hydrateCustomers,
  openCustomerCreateDialog,
  openCustomerDelete,
  openCustomerDetail,
  openCustomerEditDialog
} = customerSlice.actions;
export const {
  selectCustomerActionStatus,
  selectCustomerCreateDialogOpen,
  selectCustomerDelete,
  selectCustomerDeleteId,
  selectCustomerDetail,
  selectCustomerError,
  selectCustomerFormCustomer,
  selectCustomerListStatus,
  selectCustomers,
  selectCustomerSaveStatus,
  selectCustomerTotal
} = customerSlice.selectors;
export const { selectCustomerListRevision } = customerSlice.selectors;
