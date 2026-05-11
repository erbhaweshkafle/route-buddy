import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PublicUser } from '@route-buddy/contracts';

/**
 * Current-user slice. Fed by AuthProvider on sign-in / refresh / profile
 * fetch. Treat as the source of truth for the signed-in user anywhere in
 * the UI — no need to re-fetch from screens.
 */
export interface UserState {
  current: PublicUser | null;
}

const initialState: UserState = { current: null };

export const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setCurrent(state, action: PayloadAction<PublicUser | null>) {
      state.current = action.payload;
    },
    patchCurrent(state, action: PayloadAction<Partial<PublicUser>>) {
      if (state.current) state.current = { ...state.current, ...action.payload };
    },
    clear(state) {
      state.current = null;
    },
  },
});

export const userActions = userSlice.actions;
export const userReducer = userSlice.reducer;
