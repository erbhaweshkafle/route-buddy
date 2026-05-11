import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/**
 * Lightweight UI slice for non-screen-local state: global toasts, a
 * pending-intent flag for resuming flows after auth, etc. Kept small on
 * purpose — most UI state lives in screen components.
 */
export interface UiState {
  toast: { id: number; kind: 'info' | 'success' | 'error'; message: string } | null;
}

const initialState: UiState = { toast: null };

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showToast: {
      prepare(payload: { kind: 'info' | 'success' | 'error'; message: string }) {
        return { payload: { id: Date.now(), ...payload } };
      },
      reducer(state, action: PayloadAction<{ id: number; kind: 'info' | 'success' | 'error'; message: string }>) {
        state.toast = action.payload;
      },
    },
    clearToast(state) {
      state.toast = null;
    },
  },
});

export const uiActions = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
