import {
  login,
  verifyLogin,
  register,
  verifyEmail,
  resendOtp,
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
    set({ user: null, isAuthenticated: false });
    return;
  }

  try {
    set({ loading: true });

    const res = await getMe();

    set({
      user: res.user,
      isAuthenticated: true,
      loading: false,
    });
  } catch (err) {
    removeToken();

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,
    });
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

// ✅ Logout
export const logoutUser = (set) => async () => {
  try {
    await apiLogout();
  } catch {}

  removeToken();

  set({
    user: null,
    token: null,
    isAuthenticated: false,
  });
};

// ✅ Clear error
export const clearError = (set) => () => set({ error: null });