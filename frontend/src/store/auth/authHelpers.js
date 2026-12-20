const TOKEN_KEY = "accessToken";

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.warn("Unable to read the access token from local storage.", error);
    return null;
  }
};

export const saveToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    console.warn("Unable to save the access token to local storage.", error);
  }
};

export const removeToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    console.warn("Unable to remove the access token from local storage.", error);
  }
};