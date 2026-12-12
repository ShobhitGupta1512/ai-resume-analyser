import { getToken } from "./authHelpers";

const token = getToken();

const authState = {
  user: null,
  token: token || null,
  isAuthenticated: !!token,
  loading: false,
  error: null,
  isInitialized: false,
};

export default authState;