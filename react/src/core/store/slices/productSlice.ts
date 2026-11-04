import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  createProduct as createProductRequest,
  deleteProduct as deleteProductRequest,
  getProducts,
  updateProduct as updateProductRequest
} from '@services/api/product/productApi';
import type {
  Product,
  ProductFilters,
  ProductMutationPayload,
  ProductsResponse,
  UpdateProductPayload
} from '@services/api/product/productTypes';

export type ProductRequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface ProductState {
  items: Product[];
  total: number;
  offset: number;
  limit: number;
  listKey: string | null;
  listRequestId: string | null;
  listStatus: ProductRequestStatus;
  saveStatus: ProductRequestStatus;
  deleteStatus: ProductRequestStatus;
  deleteProductId: number | null;
  error: string | null;
}

interface HydrateProductsPayload {
  filters: ProductFilters;
  data: ProductsResponse;
}

const initialState: ProductState = {
  items: [],
  total: 0,
  offset: 0,
  limit: 10,
  listKey: null,
  listRequestId: null,
  listStatus: 'idle',
  saveStatus: 'idle',
  deleteStatus: 'idle',
  deleteProductId: null,
  error: null
};

export function getProductListKey(filters: ProductFilters): string {
  return JSON.stringify(filters);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected product error';
}

export const fetchProducts = createAsyncThunk<
  ProductsResponse,
  ProductFilters,
  { rejectValue: string }
>('product/fetchProducts', async (filters, { rejectWithValue }) => {
  try {
    const response = await getProducts(filters);
    return response.success ? response : rejectWithValue(response.message);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createProduct = createAsyncThunk<
  Product,
  ProductMutationPayload,
  { rejectValue: string }
>('product/createProduct', async (values, { rejectWithValue }) => {
  try {
    const response = await createProductRequest(values);
    if (!response.success || !response.product) {
      return rejectWithValue(response.message);
    }
    return response.product;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateProduct = createAsyncThunk<
  Product,
  UpdateProductPayload,
  { rejectValue: string }
>('product/updateProduct', async (payload, { rejectWithValue }) => {
  try {
    const response = await updateProductRequest(payload);
    if (!response.success || !response.product) {
      return rejectWithValue(response.message);
    }
    return response.product;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteProduct = createAsyncThunk<number, number, { rejectValue: string }>(
  'product/deleteProduct',
  async (id, { rejectWithValue }) => {
    try {
      const response = await deleteProductRequest(id);
      return response.success ? id : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const productSlice = createSlice({
  name: 'product',
  initialState,
  reducers: {
    hydrateProducts(state, action: PayloadAction<HydrateProductsPayload>) {
      const { filters, data } = action.payload;
      state.items = data.products;
      state.total = data.total_products;
      state.offset = data.offset;
      state.limit = data.limit;
      state.listKey = getProductListKey(filters);
      state.listStatus = 'succeeded';
      state.error = null;
    },
    openProductDelete(state, action: PayloadAction<number>) {
      state.deleteProductId = action.payload;
      state.deleteStatus = 'idle';
    },
    closeProductDelete(state) {
      state.deleteProductId = null;
      state.deleteStatus = 'idle';
    },
    clearProductError(state) {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, action) => {
        state.listKey = getProductListKey(action.meta.arg);
        state.listRequestId = action.meta.requestId;
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.items = action.payload.products;
        state.total = action.payload.total_products;
        state.offset = action.payload.offset;
        state.limit = action.payload.limit;
        state.listRequestId = null;
        state.listStatus = 'succeeded';
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.listRequestId = null;
        state.listStatus = action.meta.aborted ? 'idle' : 'failed';
        state.error = action.meta.aborted ? null : (action.payload ?? action.error.message ?? null);
      })
      .addCase(createProduct.pending, (state) => {
        state.saveStatus = 'loading';
        state.error = null;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.total += 1;
        state.saveStatus = 'succeeded';
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(updateProduct.pending, (state) => {
        state.saveStatus = 'loading';
        state.error = null;
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        const index = state.items.findIndex((product) => product.id === action.payload.id);
        if (index !== -1) state.items[index] = action.payload;
        state.saveStatus = 'succeeded';
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(deleteProduct.pending, (state) => {
        state.deleteStatus = 'loading';
        state.error = null;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.items = state.items.filter((product) => product.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
        state.deleteProductId = null;
        state.deleteStatus = 'succeeded';
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.deleteStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      });
  },
  selectors: {
    selectProducts: (state) => state.items,
    selectProductTotal: (state) => state.total,
    selectProductListKey: (state) => state.listKey,
    selectProductListStatus: (state) => state.listStatus,
    selectProductSaveStatus: (state) => state.saveStatus,
    selectProductDeleteStatus: (state) => state.deleteStatus,
    selectDeleteProductId: (state) => state.deleteProductId,
    selectProductError: (state) => state.error
  }
});

export const productReducer = productSlice.reducer;
export const { clearProductError, closeProductDelete, hydrateProducts, openProductDelete } =
  productSlice.actions;
export const {
  selectDeleteProductId,
  selectProductDeleteStatus,
  selectProductError,
  selectProductListKey,
  selectProductListStatus,
  selectProducts,
  selectProductSaveStatus,
  selectProductTotal
} = productSlice.selectors;
