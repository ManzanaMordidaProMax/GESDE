import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  Plus, 
  Search, 
  Clock, 
  AlertTriangle, 
  CheckCircle,
  BrainCircuit,
  Trash2,
  Users as UsersIcon,
  Briefcase,
  Layers
} from 'lucide-react';
import { Layout } from './components/Layout';
import { dataService } from './services/dataService';
import { analyzeWorkload } from './services/geminiService';
import { 
  Role, 
  Task, 
  User, 
  Group, 
  TaskType, 
  TaskStatus, 
  UrgencyLevel 
} from './types';

// --- Login Component ---
const Login = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const users = dataService.getUsers();
  
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Bienvenido</h1>
          <p className="text-slate-500">Seleccione un método de acceso</p>
        </div>

        <div className="space-y-4">
          <button className="w-full flex items-center justify-center space-x-3 bg-white border border-slate-300 p-3 rounded-lg hover:bg-slate-50 transition-colors font-medium text-slate-700">
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="Google" />
            <span>Continuar con Google</span>
          </button>
          <button className="w-full flex items-center justify-center space-x-3 bg-[#1877F2] text-white p-3 rounded-lg hover:bg-[#166fe5] transition-colors font-medium">
             <img src="https://www.svgrepo.com/show/448234/facebook.svg" className="w-5 h-5 brightness-0 invert" alt="Meta" />
            <span>Continuar con Meta</span>
          </button>
           <button className="w-full flex items-center justify-center space-x-3 bg-black text-white p-3 rounded-lg hover:bg-gray-800 transition-colors font-medium">
             <img src="https://www.svgrepo.com/show/494287/twitter-round.svg" className="w-5 h-5 brightness-0 invert" alt="X" />
            <span>Continuar con X</span>
          </button>
        </div>

        <div className="mt-8 pt-8 border-t border-slate-100">
          <p className="text-xs text-center text-slate-400 uppercase tracking-wider mb-4">Modo Demo: Acceso Rápido</p>
          <div className="grid grid-cols-1 gap-2">
            {users.map(u => (
              <button 
                key={u.id}
                onClick={() => onLogin(u)}
                className="flex items-center space-x-3 p-2 hover:bg-slate-50 rounded-lg transition-colors text-left"
              >
                <img src={u.avatar} alt="" className="w-8 h-8 rounded-full" />
                <div>
                  <div className="text-sm font-semibold text-slate-700">{u.name}</div>
                  <div className="text-xs text-slate-500">{u.role} - {u.groupId}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- App Component ---
export default function App() {
  // State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Data State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [taskTypes, setTaskTypes] = useState<TaskType[]>([]);
  const [loading, setLoading] = useState(true);

  // AI State
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Filters & Form State
  const [search, setSearch] = useState('');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTaskData, setNewTaskData] = useState({ title: '', description: '', assigneeId: '', typeId: '' });

  // --- Effects ---
  useEffect(() => {
    // Load initial data
    setTasks(dataService.getTasks());
    setUsers(dataService.getUsers());
    setGroups(dataService.getGroups());
    setTaskTypes(dataService.getTaskTypes());
    setLoading(false);
  }, []);

  // Save on change
  useEffect(() => { if(!loading) dataService.saveTasks(tasks); }, [tasks, loading]);
  useEffect(() => { if(!loading) dataService.saveUsers(users); }, [users, loading]);
  useEffect(() => { if(!loading) dataService.saveGroups(groups); }, [groups, loading]);
  useEffect(() => { if(!loading) dataService.saveTaskTypes(taskTypes); }, [taskTypes, loading]);

  // --- Helpers ---
  const handleLogin = (user: User) => setCurrentUser(user);
  const handleLogout = () => setCurrentUser(null);

  // Filter tasks based on user role and group
  const visibleTasks = useMemo(() => {
    if (!currentUser) return [];
    let filtered = tasks;
    // Multi-tenancy logic: Regular users/admins only see their group
    if (currentUser.role !== Role.SUPER_ADMIN) {
      filtered = filtered.filter(t => t.groupId === currentUser.groupId);
    }
    // Search filter
    if (search) {
      filtered = filtered.filter(t => 
        t.title.toLowerCase().includes(search.toLowerCase()) || 
        t.description.toLowerCase().includes(search.toLowerCase())
      );
    }
    return filtered;
  }, [tasks, currentUser, search]);

  const handleCreateTask = () => {
    if (!currentUser || !newTaskData.typeId) return;

    const deadline = dataService.calculateDeadline(newTaskData.typeId);
    
    const task: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title: newTaskData.title,
      description: newTaskData.description,
      assigneeId: newTaskData.assigneeId || currentUser.id, // Default to self if empty
      typeId: newTaskData.typeId,
      groupId: currentUser.groupId, // Assign to current user's group
      status: TaskStatus.PENDING,
      createdAt: new Date().toISOString(),
      deadline
    };

    setTasks(prev => [task, ...prev]);
    setShowTaskModal(false);
    setNewTaskData({ title: '', description: '', assigneeId: '', typeId: '' });
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleStatusChange = (id: string, newStatus: TaskStatus) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));
  };

  const handleAIAnalysis = async () => {
    setAnalyzing(true);
    const result = await analyzeWorkload(visibleTasks, users);
    setAiAnalysis(result);
    setAnalyzing(false);
  };

  // --- Views ---

  const renderDashboard = () => {
    // Stats Logic
    const total = visibleTasks.length;
    const pending = visibleTasks.filter(t => t.status === TaskStatus.PENDING).length;
    const completed = visibleTasks.filter(t => t.status === TaskStatus.COMPLETED).length;
    
    const pieData = [
      { name: 'Pendientes', value: pending, color: '#F59E0B' }, // Amber
      { name: 'En Proceso', value: visibleTasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length, color: '#3B82F6' }, // Blue
      { name: 'Completados', value: completed, color: '#10B981' }, // Green
    ];

    const tasksByUser = users
      .filter(u => currentUser?.role === Role.SUPER_ADMIN || u.groupId === currentUser?.groupId)
      .map(u => ({
        name: u.name.split(' ')[0],
        tasks: visibleTasks.filter(t => t.assigneeId === u.id).length
      }));

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Panel General</h2>
            <p className="text-slate-500">Visión global del rendimiento del equipo</p>
          </div>
          <button 
            onClick={handleAIAnalysis}
            disabled={analyzing}
            className="mt-4 md:mt-0 flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-all shadow-lg shadow-purple-200"
          >
            <BrainCircuit size={20} className={analyzing ? "animate-spin" : ""} />
            <span>{analyzing ? 'Analizando...' : 'Generar Informe IA'}</span>
          </button>
        </div>

        {/* AI Insight Box */}
        {aiAnalysis && (
           <div className="bg-white border-l-4 border-purple-500 p-6 rounded-r-lg shadow-sm animate-fade-in">
             <h3 className="text-purple-700 font-bold mb-2 flex items-center">
               <BrainCircuit size={18} className="mr-2"/> Análisis Inteligente Gemini
             </h3>
             <p className="text-slate-700 whitespace-pre-line">{aiAnalysis}</p>
           </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Trámites</p>
                <p className="text-3xl font-bold text-slate-800">{total}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                <Layers size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Pendientes</p>
                <p className="text-3xl font-bold text-slate-800">{pending}</p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg text-yellow-600">
                <Clock size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Finalizados</p>
                <p className="text-3xl font-bold text-slate-800">{completed}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg text-green-600">
                <CheckCircle size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-80">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Estado de Trámites</h3>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-80">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Carga por Personal</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tasksByUser}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="tasks" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  };

  const renderTasks = () => {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <h2 className="text-2xl font-bold text-slate-800">Gestión de Trámites</h2>
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Buscar trámite..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none w-full sm:w-64"
              />
            </div>
            <button 
              onClick={() => setShowTaskModal(true)}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              <span className="hidden sm:inline">Nuevo</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {visibleTasks.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-xl border border-dashed border-slate-300">
              <p className="text-slate-400">No se encontraron trámites.</p>
            </div>
          ) : (
            visibleTasks.map(task => {
              const urgency = dataService.getUrgency(task.deadline, task.status);
              const assignee = users.find(u => u.id === task.assigneeId);
              const type = taskTypes.find(t => t.id === task.typeId);

              let urgencyStyles = "";
              if (urgency === UrgencyLevel.RED) urgencyStyles = "border-l-4 border-l-red-500 bg-red-50/50";
              else if (urgency === UrgencyLevel.YELLOW) urgencyStyles = "border-l-4 border-l-yellow-500 bg-yellow-50/50";
              else urgencyStyles = "border-l-4 border-l-green-500";

              return (
                <div key={task.id} className={`bg-white p-4 rounded-lg shadow-sm border border-slate-200 transition-all hover:shadow-md ${urgencyStyles}`}>
                  <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          task.status === TaskStatus.COMPLETED ? 'bg-green-100 text-green-700' :
                          task.status === TaskStatus.IN_PROGRESS ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {task.status === TaskStatus.COMPLETED ? 'Completado' : 
                           task.status === TaskStatus.IN_PROGRESS ? 'En Progreso' : 'Pendiente'}
                        </span>
                        <span className="text-xs text-slate-500 font-medium tracking-wide uppercase">{type?.name}</span>
                      </div>
                      <h3 className="font-semibold text-lg text-slate-800">{task.title}</h3>
                      <p className="text-slate-500 text-sm mt-1">{task.description}</p>
                      
                      <div className="flex items-center mt-3 space-x-4">
                        <div className="flex items-center space-x-2 text-sm text-slate-600">
                          <img src={assignee?.avatar} alt="" className="w-5 h-5 rounded-full" />
                          <span>{assignee?.name || 'Sin asignar'}</span>
                        </div>
                        <div className={`flex items-center space-x-1 text-sm font-medium ${
                          urgency === UrgencyLevel.RED ? 'text-red-600' : 
                          urgency === UrgencyLevel.YELLOW ? 'text-yellow-600' : 'text-slate-500'
                        }`}>
                          <Clock size={14} />
                          <span>
                            {new Date(task.deadline).toLocaleDateString('es-ES', { 
                              day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' 
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                       <select 
                         value={task.status}
                         onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)}
                         className="text-sm border-slate-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500"
                       >
                         <option value={TaskStatus.PENDING}>Pendiente</option>
                         <option value={TaskStatus.IN_PROGRESS}>En Progreso</option>
                         <option value={TaskStatus.COMPLETED}>Completado</option>
                       </select>
                       <button 
                         onClick={() => handleDeleteTask(task.id)}
                         className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                       >
                         <Trash2 size={18} />
                       </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderAdmin = () => {
    if (currentUser?.role !== Role.SUPER_ADMIN && currentUser?.role !== Role.ADMIN) {
      return <div className="p-8 text-center text-red-500">Acceso Denegado</div>;
    }

    return (
      <div className="space-y-8">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">Administración</h2>
           <p className="text-slate-500">Gestiona grupos, usuarios y tipos de trámites</p>
        </div>

        {/* Groups Management (Only Super Admin) */}
        {currentUser.role === Role.SUPER_ADMIN && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold flex items-center"><Layers className="mr-2" size={20}/> Grupos de Trabajo</h3>
              <button className="text-sm bg-slate-800 text-white px-3 py-1.5 rounded hover:bg-slate-700">Añadir Grupo</button>
            </div>
            <div className="space-y-2">
              {groups.map(g => (
                <div key={g.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                  <div>
                    <div className="font-medium text-slate-700">{g.name}</div>
                    <div className="text-xs text-slate-500">{g.description}</div>
                  </div>
                  <span className="text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded">{g.id}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Task Types Configuration */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold flex items-center"><Briefcase className="mr-2" size={20}/> Tipos de Trámites & Plazos</h3>
              <button className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700">Añadir Tipo</button>
            </div>
             <table className="w-full text-sm text-left text-slate-600">
               <thead className="text-xs text-slate-700 uppercase bg-slate-50">
                 <tr>
                   <th className="px-4 py-3">Nombre</th>
                   <th className="px-4 py-3">Plazo (Días)</th>
                   <th className="px-4 py-3">Grupo</th>
                   <th className="px-4 py-3">Acciones</th>
                 </tr>
               </thead>
               <tbody>
                 {taskTypes.filter(t => currentUser.role === Role.SUPER_ADMIN || t.groupId === currentUser.groupId).map(t => (
                   <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50">
                     <td className="px-4 py-3 font-medium">{t.name}</td>
                     <td className="px-4 py-3">
                       <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full text-xs font-bold">{t.defaultDurationDays} días</span>
                     </td>
                     <td className="px-4 py-3">{groups.find(g => g.id === t.groupId)?.name}</td>
                     <td className="px-4 py-3">
                       <button className="text-blue-600 hover:underline">Editar</button>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
        </div>

        {/* Personnel Management */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
           <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold flex items-center"><UsersIcon className="mr-2" size={20}/> Personal</h3>
              <button className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700">Añadir Personal</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {users.filter(u => currentUser.role === Role.SUPER_ADMIN || u.groupId === currentUser.groupId).map(u => (
                <div key={u.id} className="flex items-center space-x-3 p-3 border border-slate-200 rounded-lg">
                  <img src={u.avatar} className="w-10 h-10 rounded-full" alt="" />
                  <div>
                    <div className="font-medium text-slate-800">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                    <div className="text-xs text-blue-500 mt-1">{u.role}</div>
                  </div>
                </div>
              ))}
            </div>
        </div>
      </div>
    );
  };

  // --- Render ---

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout 
      user={currentUser} 
      activeTab={activeTab} 
      onTabChange={setActiveTab}
      onLogout={handleLogout}
    >
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'tasks' && renderTasks()}
      {activeTab === 'admin' && renderAdmin()}

      {/* Create Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-800">Nuevo Trámite</h3>
              <button onClick={() => setShowTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Título</label>
                <input 
                  type="text" 
                  className="w-full border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={newTaskData.title}
                  onChange={e => setNewTaskData({...newTaskData, title: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de Trámite (Define Plazo)</label>
                <select 
                  className="w-full border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  value={newTaskData.typeId}
                  onChange={e => setNewTaskData({...newTaskData, typeId: e.target.value})}
                >
                  <option value="">Seleccionar tipo...</option>
                  {taskTypes
                    .filter(t => t.groupId === currentUser.groupId)
                    .map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.defaultDurationDays} días)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Asignar a</label>
                <select 
                  className="w-full border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  value={newTaskData.assigneeId}
                  onChange={e => setNewTaskData({...newTaskData, assigneeId: e.target.value})}
                >
                   <option value="">Auto-asignar (a mí)</option>
                   {users
                     .filter(u => u.groupId === currentUser.groupId)
                     .map(u => (
                     <option key={u.id} value={u.id}>{u.name}</option>
                   ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
                <textarea 
                  rows={3}
                  className="w-full border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={newTaskData.description}
                  onChange={e => setNewTaskData({...newTaskData, description: e.target.value})}
                />
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              <button 
                onClick={() => setShowTaskModal(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg font-medium"
              >
                Cancelar
              </button>
              <button 
                onClick={handleCreateTask}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Crear Trámite
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

// Icon helper for Modal close
function X({ size, className }: { size: number, className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
}