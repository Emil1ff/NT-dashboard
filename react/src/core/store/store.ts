import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from './slices/authSlice';
import { productReducer } from './slices/productSlice';
import { userReducer } from './slices/userSlice';
import { overviewReducer } from './slices/overviewSlice';
import { customerReducer } from './slices/customerSlice';
import { supplierReducer } from './slices/supplierSlice';
import { warehouseReducer } from './slices/warehouseSlice';

/** Creates an isolated Redux store for the browser app. */
export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      product: productReducer,
      user: userReducer,
      overview: overviewReducer,
      customer: customerReducer,
      supplier: supplierReducer,
      warehouse: warehouseReducer
    },
    devTools: import.meta.env.DEV
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
