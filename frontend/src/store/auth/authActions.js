import {
  login,
  verifyLogin,
  register,
  verifyEmail,
  resendOtp,
  requestPasswordReset as requestPasswordResetApi,
  resendPasswordResetOtp as resendPasswordResetOtpApi,
  verifyPasswordResetOtp as verifyPasswordResetOtpApi,
  resetPassword as resetPasswordApi,
  getMe,
  logout as apiLogout,
} from "../../services/api";

import {
  saveToken,
  removeToken,
  getToken,
} from "./authHelpers";

const getErrorMessage = (err) =>
  err?.response?.data?.message || err.message || "Something went wrong";

// ✅ Fetch user
export const fetchUser = (set) => async () => {
  const token = getToken();

  if (!token) {
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,
    });
    return;
  }

  set({ loading: true });

  try {
    const res = await getMe();

    set({
      user: res.user,
      token: getToken(),
      isAuthenticated: true,
    });
  } catch (err) {
    const status = err.status || err.response?.status;
    if (status === 401 || status === 403 || status === 404) {
      removeToken();

      set({
        user: null,
        token: null,
        isAuthenticated: false,
      });
    } else {
      set({ error: getErrorMessage(err) });
    }
  } finally {
    set({ loading: false });
  }
};

// ✅ Init auth
export const initAuth = (set, get) => async () => {
  const token = get().token;

  if (!token) {
    set({ isInitialized: true });
    return;
  }

  await get().fetchUser();

  set({ isInitialized: true });
};

// ✅ Set token
export const setToken = (set) => (token) => {
  saveToken(token);

  set({
    token,
    isAuthenticated: !!token,
  });
};

// ✅ Register
export const registerUser = (set) => async (data) => {
  try {
    set({ loading: true, error: null });

    const res = await register(data);

    set({ loading: false });

    return res;
  } catch (err) {
    set({ error: getErrorMessage(err), loading: false });
    throw err;
  }
};

// ✅ Verify email OTP
export const verifyEmailOTP = (set, get) => async (data) => {
  try {
    set({ loading: true, error: null });

    const res = await verifyEmail(data);
    const token = res?.accessToken;

    if (!token) throw new Error("No token received");

    saveToken(token);

    set({ token, isAuthenticated: true });

    await get().fetchUser();

    set({ loading: false });

    return res;
  } catch (err) {
    set({ error: getErrorMessage(err), loading: false });
    throw err;
  }
};

// ✅ Login
export const loginUser = (set) => async (data) => {
  try {
    set({ loading: true, error: null });

    const res = await login(data);

    set({ loading: false });

    return res;
  } catch (err) {
    set({ error: getErrorMessage(err), loading: false });
    throw err;
  }
};

// ✅ Verify login OTP
export const verifyLoginOTP = (set, get) => async (data) => {
  try {
    set({ loading: true, error: null });

    const res = await verifyLogin(data);
    const token = res?.accessToken;

    if (!token) throw new Error("No token received");

    saveToken(token);

    set({ token, isAuthenticated: true });

    await get().fetchUser();

    set({ loading: false });

    return res;
  } catch (err) {
    set({ error: getErrorMessage(err), loading: false });
    throw err;
  }
};

// ✅ Resend OTP
export const resendOtpAction = (set) => async (data) => {
  try {
    return await resendOtp(data);
  } catch (err) {
    set({ error: getErrorMessage(err) });
    throw err;
  }
};

export const requestPasswordReset = (set) => async (data) => {
  try {
    set({ loading: true, error: null });
    return await requestPasswordResetApi(data);
  } catch (err) {
    set({ error: getErrorMessage(err) });
    throw err;
  } finally {
    set({ loading: false });
  }
};

export const resendPasswordResetOtp = (set) => async (data) => {
  try {
    set({ loading: true, error: null });
    return await resendPasswordResetOtpApi(data);
  } catch (err) {
    set({ error: getErrorMessage(err) });
    throw err;
  } finally {
    set({ loading: false });
  }
};

export const verifyPasswordResetOtp = (set) => async (data) => {
  try {
    set({ loading: true, error: null });
    return await verifyPasswordResetOtpApi(data);
  } catch (err) {
    set({ error: getErrorMessage(err) });
    throw err;
  } finally {
    set({ loading: false });
  }
};

export const resetPassword = (set) => async (data) => {
  try {
    set({ loading: true, error: null });
    return await resetPasswordApi(data);
  } catch (err) {
    set({ error: getErrorMessage(err) });
    throw err;
  } finally {
    set({ loading: false });
  }
};

// ✅ Logout
export const logoutUser = (set) => async () => {
  let logoutError = null;

  try {
    await apiLogout();
  } catch (err) {
    logoutError = getErrorMessage(err);
  }

  removeToken();

  set({
    user: null,
    token: null,
    isAuthenticated: false,
    error: logoutError,
  });
};

// ✅ Clear error
export const clearError = (set) => () => set({ error: null });