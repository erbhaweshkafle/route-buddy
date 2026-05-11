import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/**
 * Auth slice — orchestrates the state machine:
 *   bootstrapping → authed | guest
 *   guest → authing → authed (on success) or guest (on failure)
 *   authed → loggingOut → guest
 */

export type AuthStatus = 'bootstrapping' | 'guest' | 'authing' | 'authed' | 'loggingOut';

export interface AuthState {
  status: AuthStatus;
  error: string | null;
}

const initialState: AuthState = {
  status: 'bootstrapping',
  error: null,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setStatus(state, action: PayloadAction<AuthStatus>) {
      state.status = action.payload;
      if (action.payload !== 'authing' && action.payload !== 'loggingOut') {
        state.error = null;
      }
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    reset() {
      return initialState;
    },
  },
});

export const authActions = authSlice.actions;
export const authReducer = authSlice.reducer;
