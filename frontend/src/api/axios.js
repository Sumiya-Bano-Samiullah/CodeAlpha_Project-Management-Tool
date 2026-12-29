import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Har request ke header mein token attach karein
api.interceptors.request.use(
  (config) => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
