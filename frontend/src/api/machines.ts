import type { Machine, MachineStatus } from '../types';
import { request } from './client';

export async function getMachines(): Promise<Machine[]> {
  return request<Machine[]>('/api/machines');
}

export async function setMachineStatus(id: string, status: MachineStatus): Promise<Machine> {
  return request<Machine>(`/api/admin/machines/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
