import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from './slices/authSlice';
import { productReducer } from './slices/productSlice';
import { userReducer } from './slices/userSlice';
import { overviewReducer } from './slices/overviewSlice';
import { customerReducer } from './slices/customerSlice';

/** Creates an isolated store for each Next.js request/client session. */
export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      product: productReducer,
      user: userReducer,
      overview: overviewReducer,
      customer: customerReducer
    },
    devTools: process.env.NODE_ENV !== 'production'
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
