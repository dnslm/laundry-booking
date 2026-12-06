import type { AuthResponse, LoginInput, RegisterInput, User } from '../types';
import { clearToken, request, setToken } from './client';
import { clearSessionUser, rememberSessionUser } from './session';

export async function login(input: LoginInput): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  setToken(response.token);
  rememberSessionUser(response.user);

  return response;
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  setToken(response.token);
  rememberSessionUser(response.user);

  return response;
}

export async function getMe(): Promise<User> {
  const response = await request<{ user: User }>('/api/auth/me');
  rememberSessionUser(response.user);

  return response.user;
}

export function logout(): void {
  clearToken();
  clearSessionUser();
}
