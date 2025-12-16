import { Group, Role, Task, TaskStatus, TaskType, UrgencyLevel, User } from '../types';

// Initial Mock Data
const INITIAL_GROUPS: Group[] = [
  { id: 'g1', name: 'Departamento Legal', description: 'Trámites judiciales y contratos' },
  { id: 'g2', name: 'Recursos Humanos', description: 'Altas, bajas y licencias' }
];

const INITIAL_USERS: User[] = [
  { id: 'u1', name: 'Admin General', email: 'admin@hub.com', avatar: 'https://picsum.photos/100/100?random=1', role: Role.SUPER_ADMIN, groupId: 'g1' },
  { id: 'u2', name: 'Carlos Ruíz', email: 'carlos@legal.com', avatar: 'https://picsum.photos/100/100?random=2', role: Role.USER, groupId: 'g1' },
  { id: 'u3', name: 'Ana López', email: 'ana@rrhh.com', avatar: 'https://picsum.photos/100/100?random=3', role: Role.USER, groupId: 'g2' }
];

const INITIAL_TYPES: TaskType[] = [
  { id: 't1', name: 'Revisión de Contrato', defaultDurationDays: 5, groupId: 'g1' },
  { id: 't2', name: 'Firma de Escritura', defaultDurationDays: 10, groupId: 'g1' },
  { id: 't3', name: 'Alta de Empleado', defaultDurationDays: 2, groupId: 'g2' }
];

const INITIAL_TASKS: Task[] = [
  {
    id: 'tk1',
    title: 'Revisar contrato TechCorp',
    description: 'Validar cláusulas de confidencialidad.',
    assigneeId: 'u2',
    typeId: 't1',
    groupId: 'g1',
    status: TaskStatus.IN_PROGRESS,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    deadline: new Date(Date.now() + 86400000 * 3).toISOString() // Green
  },
  {
    id: 'tk2',
    title: 'Escritura Propiedad #402',
    description: 'Firma urgente requerida.',
    assigneeId: 'u2',
    typeId: 't2',
    groupId: 'g1',
    status: TaskStatus.PENDING,
    createdAt: new Date(Date.now() - 86400000 * 9).toISOString(),
    deadline: new Date(Date.now() + 3600000).toISOString() // Yellow/Red edge
  },
  {
    id: 'tk3',
    title: 'Nuevo Ingreso: Dev Senior',
    description: 'Preparar equipo y accesos.',
    assigneeId: 'u3',
    typeId: 't3',
    groupId: 'g2',
    status: TaskStatus.PENDING,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    deadline: new Date(Date.now() - 86400000).toISOString() // Red (Overdue)
  }
];

// Helper to save/load from localStorage
const save = (key: string, data: any) => localStorage.setItem(key, JSON.stringify(data));
const load = <T,>(key: string, fallback: T): T => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : fallback;
};

// Data Service Class
export class DataService {
  getGroups = () => load<Group[]>('groups', INITIAL_GROUPS);
  getUsers = () => load<User[]>('users', INITIAL_USERS);
  getTaskTypes = () => load<TaskType[]>('taskTypes', INITIAL_TYPES);
  getTasks = () => load<Task[]>('tasks', INITIAL_TASKS);

  saveGroups = (data: Group[]) => save('groups', data);
  saveUsers = (data: User[]) => save('users', data);
  saveTaskTypes = (data: TaskType[]) => save('taskTypes', data);
  saveTasks = (data: Task[]) => save('tasks', data);

  // Business Logic: Calculate Urgency
  getUrgency(deadlineIso: string, status: TaskStatus): UrgencyLevel {
    if (status === TaskStatus.COMPLETED) return UrgencyLevel.GREEN;
    
    const now = new Date().getTime();
    const deadline = new Date(deadlineIso).getTime();
    const diffHours = (deadline - now) / (1000 * 60 * 60);

    if (diffHours < 0) return UrgencyLevel.RED; // Expired
    if (diffHours < 48) return UrgencyLevel.YELLOW; // Less than 2 days
    return UrgencyLevel.GREEN;
  }

  // Business Logic: Auto Deadline
  calculateDeadline(typeId: string): string {
    const types = this.getTaskTypes();
    const type = types.find(t => t.id === typeId);
    if (!type) return new Date().toISOString();
    
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + type.defaultDurationDays);
    return deadline.toISOString();
  }
}

export const dataService = new DataService();