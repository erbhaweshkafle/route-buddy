import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from './slices/auth.slice.js';
import { uiReducer } from './slices/ui.slice.js';
import { userReducer } from './slices/user.slice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer,
    ui: uiReducer,
  },
  middleware: (getDefault) =>
    getDefault({
      // Allow non-serializable action/state in a few controlled places if ever
      // needed later (e.g. reanimated values). Defaults otherwise.
      serializableCheck: true,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
