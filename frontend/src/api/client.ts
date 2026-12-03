const BASE = 'http://127.0.0.1:8000';

function getToken(): string {
  return localStorage.getItem('autoeval_token') || '';
}

export function getUser(): any {
  const s = localStorage.getItem('autoeval_user');
  return s ? JSON.parse(s) : null;
}

export function setAuth(token: string, user: any) {
  localStorage.setItem('autoeval_token', token);
  localStorage.setItem('autoeval_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('autoeval_token');
  localStorage.removeItem('autoeval_user');
}

async function req(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

async function reqBlob(path: string) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.blob();
}

// ── Auth ──────────────────────────────────────────────────────────────────
export const api = {
  health: () => req('/health'),

  register: (data: { name: string; email: string; password: string; institution?: string }) =>
    req('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  login: (email: string, password: string) =>
    req('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  googleLogin: (id_token: string) =>
    req('/auth/google', { method: 'POST', body: JSON.stringify({ id_token }) }),

  me: () => req('/auth/me'),

  updateProfile: (name: string, institution: string) =>
    req(`/auth/profile?name=${encodeURIComponent(name)}&institution=${encodeURIComponent(institution)}`, { method: 'PUT' }),

  changePassword: (currentPassword: string, newPassword: string) =>
    req(`/auth/password?current_password=${encodeURIComponent(currentPassword)}&new_password=${encodeURIComponent(newPassword)}`, { method: 'PUT' }),

  // ── Examinations ───────────────────────────────────────────────────────
  createExam: (fd: FormData) => req('/examinations', { method: 'POST', body: fd }),
  listExams: () => req('/examinations'),
  getExam: (id: number) => req(`/examinations/${id}`),
  deleteExam: (id: number) => req(`/examinations/${id}`, { method: 'DELETE' }),

  // ── Students ───────────────────────────────────────────────────────────
  addStudent: (examId: number, fd: FormData) =>
    req(`/examinations/${examId}/students`, { method: 'POST', body: fd }),
  listStudents: (examId: number) => req(`/examinations/${examId}/students`),

  // ── Evaluation ─────────────────────────────────────────────────────────
  evaluate: (examId: number, studentId: number) =>
    req(`/evaluate/${examId}/${studentId}`, { method: 'POST' }),
  getResult: (evalId: number) => req(`/evaluate/${evalId}`),
  updateResult: (evalId: number, data: { teacher_marks?: number; teacher_feedback?: string; approved?: boolean }) =>
    req(`/evaluate/${evalId}`, { method: 'PUT', body: JSON.stringify(data) }),

  // ── Folders ────────────────────────────────────────────────────────────
  listFolders: () => req('/folders'),
  createFolder: (data: { name: string; subject?: string; class_name?: string; section?: string }) =>
    req('/folders', { method: 'POST', body: JSON.stringify(data) }),
  renameFolder: (id: number, name: string) =>
    req(`/folders/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteFolder: (id: number) => req(`/folders/${id}`, { method: 'DELETE' }),
  getFolderRecords: (id: number) => req(`/folders/${id}/records`),
  addToFolder: (folderId: number, evalId: number) =>
    req(`/folders/${folderId}/records`, { method: 'POST', body: JSON.stringify({ eval_id: evalId }) }),
  deleteRecord: (folderId: number, recordId: number) =>
    req(`/folders/${folderId}/records/${recordId}`, { method: 'DELETE' }),

  // ── Reports ────────────────────────────────────────────────────────────
  downloadReport: async (evalId: number, filename: string) => {
    const blob = await reqBlob(`/reports/${evalId}/pdf`);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  },

  // ── Legacy OCR ─────────────────────────────────────────────────────────
  extractOcr: (fd: FormData) => req('/ocr', { method: 'POST', body: fd }),
};
