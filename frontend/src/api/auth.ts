import type { AuthResponse, LoginInput, RegisterInput, User } from '../types';
import { clearToken, request, setToken } from './client';

export async function login(input: LoginInput): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  setToken(response.token);

  return response;
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  setToken(response.token);

  return response;
}

export async function getMe(): Promise<User> {
  const response = await request<{ user: User }>('/api/auth/me');

  return response.user;
}

export function logout(): void {
  clearToken();
}
