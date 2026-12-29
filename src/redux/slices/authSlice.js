import { createSlice, createAsyncThunk, isAnyOf } from "@reduxjs/toolkit";
import API, { getErrorMessage } from "../../utils/axios";
import { changePassword } from "./profileSlice";

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (formData, thunkAPI) => {
    try {
      const res = await API.post("/auth/signup", formData);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (formData, thunkAPI) => {
    try {
      const res = await API.post("/auth/login", formData);
      localStorage.setItem("token", res.data.token);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  }
);

export const loginWithGoogle = createAsyncThunk(
  "auth/loginWithGoogle",
  async ({ code, nonce }, thunkAPI) => {
    try {
      const res = await API.post("/auth/google/exchange", { code, nonce });
      localStorage.setItem("token", res.data.token);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  }
);

const authSlice = createSlice({
  name: "auth",

  initialState: {
    token: localStorage.getItem("token") || null,
    loading: false,
    error: null,
  },

  reducers: {
    // The other slices clear their data on this action too.
    logout: (state) => {
      state.token = null;
      state.error = null;
      localStorage.removeItem("token");
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
      })
      // Changing the password revokes the old token and returns a new one.
      .addCase(changePassword.fulfilled, (state, action) => {
        state.token = action.payload.token;
      })
      .addMatcher(
        isAnyOf(registerUser.pending, loginUser.pending, loginWithGoogle.pending),
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )
      .addMatcher(
        isAnyOf(loginUser.fulfilled, loginWithGoogle.fulfilled),
        (state, action) => {
          state.loading = false;
          state.token = action.payload.token;
        }
      )
      .addMatcher(
        isAnyOf(registerUser.rejected, loginUser.rejected, loginWithGoogle.rejected),
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
