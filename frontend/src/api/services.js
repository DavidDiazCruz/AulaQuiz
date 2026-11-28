import client from './client';

const data = (promise) => promise.then((r) => r.data);

export const authApi = {
  login: (body) => data(client.post('/auth/login', body)),
  register: (body) => data(client.post('/auth/register', body)),
  logout: () => client.post('/auth/logout').catch(() => null),
  me: () => data(client.get('/auth/me')),
  updateProfile: (body) => data(client.put('/users/me', body)),
  changePassword: (body) => client.put('/users/me/password', body),
};

export const categoryApi = {
  list: () => data(client.get('/categories')),
  create: (body) => data(client.post('/categories', body)),
  update: (id, body) => data(client.put(`/categories/${id}`, body)),
  remove: (id) => client.delete(`/categories/${id}`),
};

export const triviaApi = {
  mine: () => data(client.get('/trivias/mine')),
  get: (id) => data(client.get(`/trivias/${id}`)),
  create: (body) => data(client.post('/trivias', body)),
  update: (id, body) => data(client.put(`/trivias/${id}`, body)),
  remove: (id) => client.delete(`/trivias/${id}`),
  publish: (id) => data(client.post(`/trivias/${id}/publish`)),
  toDraft: (id) => data(client.post(`/trivias/${id}/draft`)),
  archive: (id) => data(client.post(`/trivias/${id}/archive`)),
  addQuestion: (id, body) => data(client.post(`/trivias/${id}/questions`, body)),
  updateQuestion: (id, qid, body) => data(client.put(`/trivias/${id}/questions/${qid}`, body)),
  removeQuestion: (id, qid) => client.delete(`/trivias/${id}/questions/${qid}`),
  reorder: (id, questionIds) => data(client.put(`/trivias/${id}/questions/order`, { questionIds })),
};

export const mediaApi = {
  uploadImage: (file) => {
    const form = new FormData();
    form.append('file', file);
    return data(client.post('/media/images', form, { headers: { 'Content-Type': 'multipart/form-data' } }));
  },
};

export const teacherApi = {
  dashboard: () => data(client.get('/teacher/dashboard')),
  activity: () => data(client.get('/teacher/activity')),
};

export const playApi = {
  dashboard: () => data(client.get('/student/dashboard')),
  available: () => data(client.get('/play/trivias')),
  resolveCode: (code) => data(client.post('/play/resolve-code', { code })),
  start: (triviaId) => data(client.post(`/play/trivias/${triviaId}/attempts`)),
  state: (attemptId) => data(client.get(`/play/attempts/${attemptId}`)),
  answer: (attemptId, body) => data(client.post(`/play/attempts/${attemptId}/answers`, body)),
  finish: (attemptId) => data(client.post(`/play/attempts/${attemptId}/finish`)),
};

export const sessionApi = {
  create: (triviaId) => data(client.post('/sessions', { triviaId })),
  join: (code) => data(client.post('/sessions/join', { code })),
  state: (id) => data(client.get(`/sessions/${id}`)),
  start: (id) => data(client.post(`/sessions/${id}/start`)),
  closeQuestion: (id) => data(client.post(`/sessions/${id}/close-question`)),
  next: (id) => data(client.post(`/sessions/${id}/next`)),
  finish: (id) => data(client.post(`/sessions/${id}/finish`)),
  answer: (id, body) => data(client.post(`/sessions/${id}/answers`, body)),
};

export const resultApi = {
  mine: () => data(client.get('/results/mine')),
  detail: (id) => data(client.get(`/results/${id}`)),
  session: (id) => data(client.get(`/results/sessions/${id}`)),
};

export const adminApi = {
  stats: () => data(client.get('/admin/stats')),
  users: (params) => data(client.get('/admin/users', { params })),
  changeRole: (id, role) => data(client.patch(`/admin/users/${id}/role`, { role })),
  changeStatus: (id, active) => data(client.patch(`/admin/users/${id}/status`, { active })),
};
