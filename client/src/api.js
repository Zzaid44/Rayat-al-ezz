import axios from "axios";
import toast from "react-hot-toast";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5050/api",
  timeout: 12000,
});
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && sessionStorage.token) {
      sessionStorage.removeItem("token");
      location.assign("/login");
    }
    return Promise.reject(error);
  },
);
export async function send(method, url, data, message) {
  try {
    const result = await api({ method, url, data });
    if (message) toast.success(message);
    return result.data;
  } catch (error) {
    toast.error(
      error.response?.data?.message || "Server unavailable. Please retry.",
    );
  }
}
export default api;
