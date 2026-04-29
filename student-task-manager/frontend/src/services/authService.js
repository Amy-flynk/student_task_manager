import api from "./api";

export async function register(data) {
  const { data: res } = await api.post("/auth/register", data);
  if (res.token) {
    localStorage.setItem("authToken", res.token);
  }
  return res;
}

export async function login(data) {
  const { data: res } = await api.post("/auth/login", data);
  if (res.token) {
    localStorage.setItem("authToken", res.token);
  }
  return res;
}

export async function getCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data;
}

export function logout() {
  localStorage.removeItem("authToken");
}

export function isLoggedIn() {
  return Boolean(localStorage.getItem("authToken"));
}
