import type { Machine } from '../types';
import { request } from './client';

export async function getMachines(): Promise<Machine[]> {
  return request<Machine[]>('/api/machines');
}
