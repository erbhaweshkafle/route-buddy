import { configureStore } from '@reduxjs/toolkit';
import { adsReducer } from './slices/ads.slice.js';
import { authReducer } from './slices/auth.slice.js';
import { parcelsReducer } from './slices/parcels.slice.js';
import { uiReducer } from './slices/ui.slice.js';
import { userReducer } from './slices/user.slice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer,
    parcels: parcelsReducer,
    ads: adsReducer,
    ui: uiReducer,
  },
  middleware: (getDefault) =>
    getDefault({
      serializableCheck: true,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
