import React, { useState, useEffect } from 'react';
import projectService from '../services/projectService';
import clientService from '../services/clientService';
import taskService from '../services/taskService';
import userService from '../services/userService';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { FiPlus, FiX, FiCheckCircle, FiCircle, FiTrash2, FiBarChart2, FiUsers, FiClock, FiList, FiCalendar, FiBriefcase } from 'react-icons/fi';
import { format } from 'date-fns';
import { Gantt, ViewMode } from 'gantt-task-react';
import 'gantt-task-react/dist/index.css';

export default function ProjectsPage() {
  const { user } = useAuthStore();
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [systemUsers, setSystemUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [activeProject, setActiveProject] = useState(null);
  
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  
  const [viewMode, setViewMode] = useState('gantt');
  const [ganttScale, setGanttScale] = useState(ViewMode.Day);

  const [formData, setFormData] = useState({ name: '', description: '', project_type: 'Solar', status: 'Planteado', client_id: '', budget: '' });
  
  const [assignType, setAssignType] = useState('user'); // 'user' | 'department'
  const [newTaskData, setNewTaskData] = useState({ name: '', description: '', assigned_to: '', assigned_department: '', status: 'pending', due_date: '' });

  const DEPARTMENTS = ["Ingeniería", "Operaciones", "Mantenimiento", "Administración", "Ventas", "Dirección", "Recursos Humanos"];

  const hasRole = (roleNames) => {
    if (!user || !user.roles) return false;
    return user.roles.some(r => {
      if (typeof r === 'string') return roleNames.includes(r.toLowerCase());
      return roleNames.includes(r.name?.toLowerCase());
    });
  };
  const isEmployee = hasRole(['employee']) && !hasRole(['admin', 'manager']);
  const canManageProjects = hasRole(['admin', 'manager']);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [projData, clientData, usersData] = await Promise.all([
        projectService.getProjects(),
        clientService.getClients(),
        canManageProjects ? userService.getUsers({ page: 1, limit: 100 }) : Promise.resolve({ data: [] })
      ]);
      setProjects(projData);
      setClients(clientData);
      if (usersData.data) {
        setSystemUsers(Array.isArray(usersData.data) ? usersData.data : usersData);
      }
    } catch (error) {
      toast.error('Error al cargar datos principales');
    } finally {
      setLoading(false);
    }
  };

  const handleProjectSubmit = async (e) => {
    e.preventDefault();
    if (!canManageProjects) return;
    try {
      await projectService.createProject(formData);
      toast.success('Proyecto Inicializado');
      setShowProjectModal(false);
      setFormData({ name: '', description: '', project_type: 'Solar', status: 'Planteado', client_id: '', budget: '' });
      fetchData();
    } catch (error) {
      toast.error('Error al definir proyecto');
    }
  };

  const openTasksModal = async (project) => {
    setActiveProject(project);
    setShowTasksModal(true);
    fetchTasks(project.id);
  };

  const fetchTasks = async (projectId) => {
    setLoadingTasks(true);
    try {
      const data = await taskService.getTasksByProject(projectId);
      setTasks(data);
    } catch (error) {
      toast.error('Fallo al recuperar planimetría (tareas)');
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!canManageProjects || !newTaskData.name) return;

    const payload = { ...newTaskData, project_id: activeProject.id };
    if (assignType === 'user') payload.assigned_department = null;
    else payload.assigned_to = null;

    try {
      await taskService.createTask(payload);
      toast.success('Nodo de tarea integrado');
      setNewTaskData({ name: '', description: '', assigned_to: '', assigned_department: '', status: 'pending', due_date: '' });
      fetchTasks(activeProject.id);
      fetchData();
    } catch (error) {
      toast.error('Error al empaquetar tarea');
    }
  };

  const getTaskPermission = (task) => {
    if (!isEmployee) return true; // Manager/Admin total override
    if (task.assigned_to && task.assigned_to === user.id) return true; // Suya
    // Si fue asignada a su depto (texto exacto)
    if (task.assigned_department && user.department && task.assigned_department.toLowerCase() === user.department.toLowerCase()) return true;
    return false;
  };

  const toggleTaskStatus = async (task) => {
    if (!getTaskPermission(task)) {
       toast.error('Acceso Restringido: Reclame esta tarea o delegue a su área.');
       return;
    }
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      await taskService.updateTask(task.id, { status: newStatus });
      fetchTasks(activeProject.id);
      fetchData();
    } catch (error) {
      toast.error('Falla transaccional al cambiar estado');
    }
  };

  const handleGanttProgressChange = async (ganttTask, progress) => {
    const originalTask = tasks.find(t => t.id.toString() === ganttTask.id);
    if (!originalTask) return;
    if (!getTaskPermission(originalTask)) {
       toast.error('Acceso Restringido');
       return;
    }
    
    // Convertir de % a Estado (Gantt envía 100)
    const newStatus = progress === 100 ? 'completed' : 'in_progress';
    try {
      await taskService.updateTask(originalTask.id, { status: newStatus });
      fetchTasks(activeProject.id);
      fetchData();
    } catch (error) {
      toast.error('Error calculando progreso');
    }
  };

  const handleGanttDateChange = async (ganttTask) => {
     if(!canManageProjects) {
         toast.error("Solo la gerencia puede alterar tiempos objetivos");
         fetchTasks(activeProject.id); // Revertir en UI
         return;
     }
     
     const originalTask = tasks.find(t => t.id.toString() === ganttTask.id);
     if(!originalTask) return;

     try {
       await taskService.updateTask(originalTask.id, { due_date: format(ganttTask.end, 'yyyy-MM-dd') });
       fetchTasks(activeProject.id);
     } catch(error) {
       toast.error("Error recalibrando fechas");
     }
  };

  const handleDeleteTask = async (taskId) => {
    if (!canManageProjects) return;
    try {
      await taskService.deleteTask(taskId);
      toast.success('Segmento eliminado permanentemente');
      fetchTasks(activeProject.id);
      fetchData();
    } catch (error) {
      toast.error('Error descartando tarea');
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'terminado': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'en progreso': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      default: return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    }
  };

  const mappedGanttTasks = tasks.map((t, idx) => {
     const startDate = new Date(t.created_at);
     // Si no hay due_date, asigna unos días adelante
     const endDate = t.due_date ? new Date(t.due_date) : new Date(startDate.getTime() + 86400000 * 3);
     
     // Frappe/React Gantt obliga fin > inicio
     if (endDate.getTime() <= startDate.getTime()) {
         endDate.setDate(endDate.getDate() + 1);
     }

     return {
         id: t.id.toString(),
         name: t.name,
         start: startDate,
         end: endDate,
         progress: t.status === 'completed' ? 100 : (t.status === 'in_progress' ? 50 : 0),
         type: 'task',
         isDisabled: !getTaskPermission(t) && !canManageProjects, // Solo bloqueamos drag si no es gerente
         styles: { 
            progressColor: t.status === 'completed' ? '#10b981' : '#6366f1', 
            progressSelectedColor: '#f59e0b',
            backgroundColor: t.status === 'completed' ? '#a7f3d0' : '#c7d2fe'
         }
     }
  });

  return (
    <div className="p-4 md:p-8 min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Hero */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight">Portafolio de Infraestructura</h1>
            <p className="text-slate-500 mt-2 text-md md:text-lg">Supervisa líneas de tiempo y delegación de recursos en granjas escalables.</p>
          </div>
          {canManageProjects && (
            <button 
              onClick={() => setShowProjectModal(true)} 
              className="mt-6 md:mt-0 flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-3 rounded-xl shadow-lg transition-transform transform hover:-translate-y-0.5 font-bold"
            >
              <FiPlus size={20} />
              Arrancar Proyecto
            </button>
          )}
        </div>

        {/* Loading / Empty State */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-slate-100">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-50 mb-4">
              <FiBarChart2 size={32} className="text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-700 mb-2">Red de Proyectos Virgen</h3>
            <p className="text-slate-500">Ejecuta el protocolo de creación para inicializar la matriz.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {projects.map(project => {
              const total = parseInt(project.total_tasks) || 0;
              const completed = parseInt(project.completed_tasks) || 0;
              const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
              
              return (
                <div key={project.id} className="group bg-white rounded-3xl p-6 shadow-sm hover:shadow-xl border border-slate-100 transition-all duration-300 flex flex-col justify-between cursor-pointer focus:ring-4 focus:ring-indigo-500 outline-none" tabIndex="0" onClick={() => openTasksModal(project)} onKeyDown={(e)=>e.key === 'Enter' && openTasksModal(project)}>
                  
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg border ${getStatusColor(project.status)}`}>
                        {project.status}
                      </span>
                      <span className="text-3xl bg-slate-50 p-2 rounded-xl text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        {project.project_type.toLowerCase().includes('solar') ? '☀️' : 
                         project.project_type.toLowerCase().includes('wind') || project.project_type.toLowerCase().includes('eólico') ? '🌬️' : '⚡'}
                      </span>
                    </div>

                    <h3 className="text-2xl font-bold text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors line-clamp-1">{project.name}</h3>
                    <p className="text-slate-500 text-sm mb-4 line-clamp-2 min-h-[40px]">{project.description || 'Sin memoria descriptiva.'}</p>

                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                       <FiBriefcase className="text-slate-400" />
                       <span className="truncate">{project.client_name || 'Entidad Interna'}</span>
                    </div>
                  </div>

                  <div className="mt-6 pt-6 border-t border-slate-100">
                    <div className="flex justify-between text-sm font-bold mb-2">
                      <span className="text-slate-500">Métricas de Avance</span>
                      <span className={progress === 100 ? 'text-emerald-600' : 'text-indigo-600'}>{progress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 mb-2 overflow-hidden shadow-inner">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-500 to-indigo-600'}`} 
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    <p className="text-xs font-semibold text-slate-400 text-right">{completed} de {total} completadas</p>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Modal: Tareas del Proyecto */}
        {showTasksModal && activeProject && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex justify-center items-center z-50 p-2 sm:p-4 animate-fade-in">
            <div className="bg-slate-50 rounded-[2rem] shadow-2xl w-full max-w-7xl h-[95vh] flex flex-col overflow-hidden animate-slide-up border border-slate-700">
              
              {/* Header */}
              <div className="relative bg-slate-900 p-6 md:p-8 text-white shrink-0 border-b border-indigo-500/20">
                <button onClick={() => setShowTasksModal(false)} className="absolute top-6 right-6 text-slate-400 hover:text-white transition bg-slate-800 hover:bg-slate-700 p-3 rounded-full focus:ring-4 focus:ring-slate-500 outline-none">
                  <FiX size={20} />
                </button>
                <div className="inline-block px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-lg text-xs font-black uppercase tracking-widest mb-3 border border-indigo-500/30">
                  {activeProject.project_type}
                </div>
                <h2 className="text-3xl lg:text-4xl font-extrabold mb-2 tracking-tight">{activeProject.name}</h2>
                <p className="text-slate-400 max-w-3xl line-clamp-2 text-sm font-medium">{activeProject.description}</p>
              </div>

              {/* Controles y Contenido */}
              <div className="flex-1 overflow-y-auto flex flex-col lg:flex-row relative">
                
                {/* Zona Principal (Gantt o Lista) */}
                <div className="flex-1 p-6 lg:p-8 bg-white overflow-hidden flex flex-col">
                  
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
                      <h3 className="text-2xl font-bold text-slate-800 tracking-tight">Timeline Tecnológico</h3>
                      
                      {/* Vistas */}
                      <div className="flex gap-2">
                          <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                            <button onClick={() => setViewMode('list')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                                <FiList /> Lista
                            </button>
                            <button onClick={() => setViewMode('gantt')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${viewMode === 'gantt' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                                <FiCalendar /> Gantt
                            </button>
                          </div>
                          
                          {/* Botones Escala Gantt */}
                          {viewMode === 'gantt' && (
                             <div className="hidden sm:flex bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                                <button onClick={() => setGanttScale(ViewMode.Day)} className={`px-3 py-2 text-xs font-bold uppercase transition-all rounded-lg ${ganttScale === ViewMode.Day ? 'bg-slate-300 text-slate-800 shadow-inner' : 'text-slate-500 hover:text-slate-800'}`}>Día</button>
                                <button onClick={() => setGanttScale(ViewMode.Week)} className={`px-3 py-2 text-xs font-bold uppercase transition-all rounded-lg ${ganttScale === ViewMode.Week ? 'bg-slate-300 text-slate-800 shadow-inner' : 'text-slate-500 hover:text-slate-800'}`}>Semana</button>
                                <button onClick={() => setGanttScale(ViewMode.Month)} className={`px-3 py-2 text-xs font-bold uppercase transition-all rounded-lg ${ganttScale === ViewMode.Month ? 'bg-slate-300 text-slate-800 shadow-inner' : 'text-slate-500 hover:text-slate-800'}`}>Mes</button>
                             </div>
                          )}
                      </div>
                  </div>
                  
                  {loadingTasks ? (
                    <div className="flex-1 flex justify-center items-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
                  ) : tasks.length === 0 ? (
                    <div className="flex-1 flex flex-col justify-center items-center border-2 border-dashed border-slate-200 rounded-[2rem] p-10 bg-slate-50">
                      <FiCalendar size={60} className="text-slate-300 mb-4" />
                      <h4 className="text-xl font-bold text-slate-500">Matriz en Blanco</h4>
                      <p className="text-slate-400">Si eres administrador, propón actividades en el panel lateral.</p>
                    </div>
                  ) : (
                    viewMode === 'list' ? (
                        <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                          {tasks.map(task => {
                            const hasAccess = getTaskPermission(task);

                            return (
                            <div key={task.id} className={`group border-2 ${task.status === 'completed' ? 'border-emerald-100 bg-emerald-50/20' : 'border-slate-100 bg-white'} rounded-2xl p-5 transition-all hover:shadow-lg flex items-start gap-4`}>
                              <button 
                                onClick={() => toggleTaskStatus(task)}
                                className={`mt-1 flex-shrink-0 transition-all transform hover:scale-110 ${task.status === 'completed' ? 'text-emerald-500' : 'text-slate-300'} ${hasAccess ? 'cursor-pointer' : 'cursor-not-allowed opacity-40'}`}
                              >
                                {task.status === 'completed' ? <FiCheckCircle size={32} /> : <FiCircle size={32} />}
                              </button>
                              
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1">
                                  <h4 className={`text-lg font-bold truncate ${task.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                                    {task.name}
                                  </h4>
                                  {/* Badges de propiedad */}
                                  {hasAccess && isEmployee && <span className="bg-indigo-600 text-white text-[10px] px-2 py-0.5 rounded shadow-sm font-black uppercase tracking-widest shrink-0 shrink-0 select-none cursor-default">Autorizado</span>}
                                  {task.assigned_department && !task.assigned_to && <span className="bg-sky-100 text-sky-700 text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-widest shrink-0 select-none">{task.assigned_department}</span>}
                                </div>

                                {task.description && (
                                  <p className={`text-sm mb-3 line-clamp-2 ${task.status === 'completed' ? 'text-slate-400' : 'text-slate-500'}`}>{task.description}</p>
                                )}
                                
                                <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                  {task.due_date && (
                                    <span className="flex items-center gap-1 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                                      <FiClock className="text-slate-400" /> {format(new Date(task.due_date), 'dd MMM yyyy')}
                                    </span>
                                  )}
                                  {task.first_name ? (
                                    <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg border border-indigo-100">
                                      <FiUsers /> {task.first_name} {task.last_name}
                                    </span>
                                  ) : task.assigned_department ? (
                                    <span className="flex items-center gap-1 bg-sky-50 text-sky-700 px-3 py-1.5 rounded-lg border border-sky-100">
                                      <FiBriefcase /> Equipo {task.assigned_department}
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1 bg-rose-50 text-rose-700 px-3 py-1.5 rounded-lg border border-rose-100">
                                      <FiUsers /> Alerta: Sin Dueño
                                    </span>
                                  )}
                                </div>
                              </div>
    
                              {canManageProjects && (
                                <button onClick={() => handleDeleteTask(task.id)} className="text-slate-300 hover:text-rose-500 hover:bg-rose-50 p-3 rounded-xl transition-colors focus:ring-4 focus:outline-none">
                                  <FiTrash2 size={20} />
                                </button>
                              )}
                            </div>
                            )
                          })}
                        </div>
                    ) : (
                        <div className="flex-1 overflow-x-auto bg-slate-50 border border-slate-200 p-2 sm:p-4 rounded-[2rem] shadow-inner custom-scrollbar relative font-sans">
                            {/* Verdadero Gantt Corporativo en SVG */}
                            <Gantt 
                              tasks={mappedGanttTasks} 
                              viewMode={ganttScale}
                              onProgressChange={handleGanttProgressChange}
                              onDateChange={handleGanttDateChange}
                              locale="es"
                              barCornerRadius={8}
                              fontFamily="inherit"
                              arrowColor="#818cf8"
                              todayColor="rgba(167, 243, 208, 0.3)"
                              headerHeight={50}
                            />
                        </div>
                    )
                  )}
                </div>

                {/* Formulario Nueva Tarea Lateral */}
                {canManageProjects && (
                  <div className="w-full lg:w-[350px] bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 p-6 lg:p-8 shrink-0 flex flex-col overflow-y-auto custom-scrollbar">
                    <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2 tracking-tight">
                        <FiPlus className="text-indigo-600 bg-indigo-100 p-1 rounded-md" size={30} /> 
                        Desplegar Tarea
                    </h3>
                    
                    <form onSubmit={handleCreateTask} className="space-y-6 flex-1">
                      
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Asignar Responsabilidad a:</label>
                          <div className="grid grid-cols-2 gap-2 mb-4 bg-slate-100 p-1 rounded-xl">
                             <button type="button" onClick={()=>setAssignType('user')} className={`py-2 text-xs font-bold uppercase tracking-widest transition-all rounded-lg shadow-sm ${assignType === 'user' ? 'bg-indigo-600 text-white' : 'bg-transparent text-slate-500 hover:text-slate-800'}`}>Persona</button>
                             <button type="button" onClick={()=>setAssignType('department')} className={`py-2 text-xs font-bold uppercase tracking-widest transition-all rounded-lg shadow-sm ${assignType === 'department' ? 'bg-sky-500 text-white' : 'bg-transparent text-slate-500 hover:text-slate-800'}`}>Área</button>
                          </div>

                          {assignType === 'user' ? (
                            <select 
                              required 
                              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm font-bold text-slate-700 appearance-none"
                              value={newTaskData.assigned_to} onChange={e => setNewTaskData({...newTaskData, assigned_to: e.target.value})}
                            >
                              <option value="">Seleccionar Empleado...</option>
                              {systemUsers.map(emp => (
                                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                              ))}
                            </select>
                          ) : (
                            <select 
                              required 
                              className="w-full px-4 py-3 bg-sky-50 border border-sky-200 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none transition-all text-sm font-bold text-sky-800 appearance-none"
                              value={newTaskData.assigned_department} onChange={e => setNewTaskData({...newTaskData, assigned_department: e.target.value})}
                            >
                              <option value="">Seleccionar Departamento...</option>
                              {DEPARTMENTS.map(dep => <option key={dep} value={dep}>{dep}</option>)}
                            </select>
                          )}
                      </div>

                      <div>
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Concepto Operativo</label>
                        <input 
                          type="text" required 
                          placeholder="Ej. Análisis de Red..."
                          className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all shadow-sm font-bold text-slate-800 placeholder-slate-300"
                          value={newTaskData.name} onChange={e => setNewTaskData({...newTaskData, name: e.target.value})} 
                        />
                      </div>
                      
                      <div>
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Rumbo / Límite</label>
                        <input 
                          type="date" 
                          className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all shadow-sm font-bold text-slate-600 appearance-none"
                          value={newTaskData.due_date} onChange={e => setNewTaskData({...newTaskData, due_date: e.target.value})} 
                        />
                      </div>
                      
                      <button type="submit" className="w-full bg-slate-900 text-white font-black uppercase tracking-widest px-6 py-5 mt-4 rounded-2xl hover:bg-indigo-600 transition-colors shadow-xl focus:ring-4 focus:ring-indigo-500/30 outline-none">
                        Transcribir Tarea
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal: Crear Proyecto */}
        {showProjectModal && canManageProjects && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex justify-center items-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col border border-slate-200 animate-slide-up">
              <div className="bg-slate-50 px-8 py-5 border-b border-slate-100 flex justify-between items-center shrink-0">
                <h2 className="text-2xl font-bold text-slate-800">Definir Enfoque de Proyecto</h2>
                <button onClick={() => setShowProjectModal(false)} className="text-slate-400 hover:text-slate-600 bg-white shadow-sm p-2 rounded-full focus:outline-none focus:ring-4 focus:ring-slate-300"><FiX size={20} /></button>
              </div>
              <form onSubmit={handleProjectSubmit} className="p-8 space-y-6 overflow-y-auto pattern-diagonal-lines pattern-slate-50 pattern-bg-white pattern-size-4 opacity-100">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nombre</label>
                  <input required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-bold" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Descripción</label>
                  <textarea className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium" rows="3" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Energía</label>
                    <select required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium appearance-none" value={formData.project_type} onChange={e => setFormData({...formData, project_type: e.target.value})}>
                      <option value="Solar">Solar</option>
                      <option value="Wind">Eólica</option>
                      <option value="Hydro">Hidroeléctrica</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Estado</label>
                    <select required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium appearance-none" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                      <option value="Planteado">Planteado</option>
                      <option value="En progreso">Activo</option>
                      <option value="Terminado">Terminado</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Presupuesto Aprobado (USD)</label>
                  <input type="number" step="0.01" required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-bold" value={formData.budget} onChange={e => setFormData({...formData, budget: e.target.value})} placeholder="Ej. 1500000.00" />
                </div>
                
                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                  <button type="button" onClick={() => setShowProjectModal(false)} className="px-6 py-3 font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition">Cancelar</button>
                  <button type="submit" className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 transition lg:text-lg tracking-wide uppercase">Lanzar Proyecto</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
