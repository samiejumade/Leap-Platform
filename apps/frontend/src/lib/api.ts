import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Handle 401 — clear user and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;

// ─── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; password: string; fullName: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

// ─── Courses ──────────────────────────────────────────────────────────────────
export const coursesApi = {
  list:     (params?: { category?: string; all?: boolean })    => api.get('/courses', { params }),
  get:      (id: string)                        => api.get(`/courses/${id}`),
  create:   (data: any)                         => api.post('/courses', data),
  update:   (id: string, data: any)             => api.put(`/courses/${id}`, data),
  enroll:   (id: string)                        => api.post(`/courses/${id}/enroll`),
  cancel:   (id: string)                        => api.delete(`/courses/${id}/enroll`),
  getLessons: (id: string)                      => api.get(`/courses/${id}/lessons`),
  addLesson:  (id: string, data: any)           => api.post(`/courses/${id}/lessons`, data),
  setupExam:  (id: string, data: any)           => api.post(`/courses/${id}/exam/setup`, data),
  getExam:    (id: string)                      => api.get(`/courses/${id}/exam`),
  submitExam: (id: string, answers: Record<string, string>) =>
    api.post(`/courses/${id}/exam`, { answers }),
};

// ─── Enrollments ──────────────────────────────────────────────────────────────
export const enrollmentsApi = {
  myEnrollments: () => api.get('/courses/my-enrollments'),
};

// ─── Progress ─────────────────────────────────────────────────────────────────
export const progressApi = {
  complete:    (lessonId: string, timeSpentSeconds?: number) =>
    api.post(`/lessons/${lessonId}/complete`, { timeSpentSeconds }),
  getCourseProgress: (courseId: string) =>
    api.get(`/lessons/progress/${courseId}`),
};

// ─── Certificates ─────────────────────────────────────────────────────────────
export const certificatesApi = {
  my:     ()         => api.get('/certificates/my'),
  get:    (id: string) => api.get(`/certificates/${id}`),
  verify: (id: string) => api.get(`/certificates/verify/${id}`),
};
