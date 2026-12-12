import { create } from "zustand";

import authState from "./authState";

import {
  fetchUser,
  initAuth,
  setToken,
  registerUser,
  verifyEmailOTP,
  loginUser,
  verifyLoginOTP,
  resendOtpAction,
  logoutUser,
  clearError,
} from "./authActions";

const useAuthStore = create((set, get) => ({
  ...authState,

  fetchUser: fetchUser(set),
  initAuth: initAuth(set, get),

  setToken: setToken(set),
  registerUser: registerUser(set),
  verifyEmailOTP: verifyEmailOTP(set, get),

  loginUser: loginUser(set),
  verifyLoginOTP: verifyLoginOTP(set, get),

  resendOtp: resendOtpAction(set),
  logoutUser: logoutUser(set),

  clearError: clearError(set),
}));

export default useAuthStore;