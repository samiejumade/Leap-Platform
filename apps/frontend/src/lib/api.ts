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
  login:  (data: { email: string; password: string }) => api.post('/auth/login', data),
  logout: ()           => api.post('/auth/logout'),
  me:     ()           => api.get('/auth/me'),
};

// ─── Courses ──────────────────────────────────────────────────────────────────
export const coursesApi = {
  list:     (params?: any)           => api.get('/courses', { params }),
  get:      (id: string)             => api.get(`/courses/${id}`),
  create:   (data: any)              => api.post('/courses', data),
  update:   (id: string, data: any)  => api.put(`/courses/${id}`, data),
  enroll:   (id: string)             => api.post(`/courses/${id}/enroll`),
  cancel:   (id: string)             => api.delete(`/courses/${id}/enroll`),
  getLessons: (id: string)           => api.get(`/courses/${id}/lessons`),
  addLesson:  (id: string, data: any)=> api.post(`/courses/${id}/lessons`, data),
  setupExam:  (id: string, data: any)=> api.post(`/courses/${id}/exam/setup`, data),
  getExam:    (id: string)           => api.get(`/courses/${id}/exam`),
  submitExam: (id: string, answers: Record<string, string>) =>
    api.post(`/courses/${id}/exam`, { answers }),
  myEnrollments: () => api.get('/courses/my-enrollments'),
};

// ─── Modules & Chapters ───────────────────────────────────────────────────────
export const modulesApi = {
  getByCourse:     (courseId: string)  => api.get(`/courses/${courseId}/modules`),
  completeChapter: (chapterId: string, timeSpentSecs?: number) =>
    api.post(`/chapters/${chapterId}/complete`, { timeSpentSecs }),
  submitQuiz: (chapterId: string, answers: string[]) =>
    api.post(`/chapters/${chapterId}/quiz`, { answers }),
  getChapter: (chapterId: string) => api.get(`/chapters/${chapterId}`),
  // Admin
  createModule:  (courseId: string, data: any) => api.post(`/admin/courses/${courseId}/modules`, data),
  updateModule:  (moduleId: string, data: any) => api.put(`/admin/modules/${moduleId}`, data),
  deleteModule:  (moduleId: string)            => api.delete(`/admin/modules/${moduleId}`),
  createChapter: (moduleId: string, data: any) => api.post(`/admin/modules/${moduleId}/chapters`, data),
  updateChapter: (chapterId: string, data: any)=> api.put(`/admin/chapters/${chapterId}`, data),
  deleteChapter: (chapterId: string)           => api.delete(`/admin/chapters/${chapterId}`),
  analytics:     (courseId: string)            => api.get(`/admin/courses/${courseId}/analytics`),
};

// ─── Progress ─────────────────────────────────────────────────────────────────
export const progressApi = {
  complete:          (lessonId: string, timeSpentSeconds?: number) =>
    api.post(`/lessons/${lessonId}/complete`, { timeSpentSeconds }),
  getCourseProgress: (courseId: string) => api.get(`/lessons/progress/${courseId}`),
};

// ─── Enrollments ─────────────────────────────────────────────────────────────
export const enrollmentsApi = {
  myEnrollments: () => api.get('/courses/my-enrollments'),
};

// ─── Certificates ─────────────────────────────────────────────────────────────
export const certificatesApi = {
  my:     ()           => api.get('/certificates/my'),
  get:    (id: string) => api.get(`/certificates/${id}`),
  verify: (id: string) => api.get(`/certificates/verify/${id}`),
  adminAll: ()         => api.get('/certificates/admin/all'),
  reissue:  (id: string) => api.post(`/certificates/${id}/reissue`),
};
