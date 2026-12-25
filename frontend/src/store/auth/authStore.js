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
  requestPasswordReset,
  resendPasswordResetOtp,
  verifyPasswordResetOtp,
  resetPassword,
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
  requestPasswordReset: requestPasswordReset(set),
  resendPasswordResetOtp: resendPasswordResetOtp(set),
  verifyPasswordResetOtp: verifyPasswordResetOtp(set),
  resetPassword: resetPassword(set),
  logoutUser: logoutUser(set),

  clearError: clearError(set),
}));

export default useAuthStore;