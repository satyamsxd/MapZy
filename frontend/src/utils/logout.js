export const logout = () => {
  localStorage.removeItem("mapzy_token");
  localStorage.removeItem("mapzy_user");
  window.location.href = "/auth";
};
