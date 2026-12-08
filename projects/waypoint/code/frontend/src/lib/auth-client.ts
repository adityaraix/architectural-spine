import { api } from './api-client';
import type { User } from '@/types/api';

export function signup(email: string, password: string) {
  return api.post<User>('/auth/signup', { email, password });
}

export function login(email: string, password: string) {
  return api.post<User>('/auth/login', { email, password });
}

export function logout() {
  return api.post<void>('/auth/logout');
}

export function getCurrentUser() {
  return api.get<User>('/auth/me');
}
