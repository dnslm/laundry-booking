import type { Machine, MachineStatus } from '../types';
import { mockGetMachines, mockSetMachineStatus } from './mocks';

export async function getMachines(): Promise<Machine[]> {
  return mockGetMachines();
}

export async function setMachineStatus(id: string, status: MachineStatus): Promise<Machine> {
  return mockSetMachineStatus(id, status);
}
