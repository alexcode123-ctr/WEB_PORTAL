import React, { useEffect, useState } from 'react';
import userService from '../services/userService';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { FiUserPlus, FiEdit2, FiTrash2, FiShield, FiBriefcase, FiMail, FiPhone } from 'react-icons/fi';

export default function UsersPage() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    password: '', 
    department: '',
    position: '',
    phone: '',
    role_id: '3' // Default employee
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getUsers({ page: 1, limit: 100 });
      setUsers(Array.isArray(data.data) ? data.data : data);
    } catch (err) {
      toast.error('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        password: '',
        department: user.department || '',
        position: user.position || '',
        phone: user.phone || '',
        role_id: user.roles?.[0]?.id || '3'
      });
    } else {
      setEditingUser(null);
      setFormData({
        email: '',
        first_name: '',
        last_name: '',
        password: '',
        department: '',
        position: '',
        phone: '',
        role_id: '3'
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingUser) {
        await userService.updateUser(editingUser.id, formData);
        toast.success('Usuario actualizado');
      } else {
        await userService.createUser(formData);
        toast.success('Usuario creado');
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al procesar la solicitud');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (id === currentUser.id) return toast.error('No puedes eliminarte a ti mismo');
    
    // Custom modern confirm logic
    if (window.confirm('¿Confirmas la eliminación de este usuario/rol?')) {
      try {
        await userService.deleteUser(id);
        toast.success('Usuario eliminado');
        fetchUsers();
      } catch (err) {
        toast.error('Error al eliminar');
      }
    }
  };

  const getRoleBadge = (roles) => {
    const roleMap = {
      'admin': { color: 'bg-rose-500/10 text-rose-600 border-rose-500/20', icon: <FiShield className="inline mr-1" /> },
      'manager': { color: 'bg-violet-500/10 text-violet-600 border-violet-500/20', icon: <FiBriefcase className="inline mr-1" /> },
      'employee': { color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20', icon: <FiUserPlus className="inline mr-1" /> }
    };
    
    if (!roles || roles.length === 0) return <span className="text-gray-400 italic text-sm">Sin Rol</span>;
    // Assume 1 role for simplicity
    const roleName = roles[0]?.name?.toLowerCase() || 'employee';
    const mapping = roleMap[roleName] || roleMap['employee'];

    return (
      <span className={`px-3 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider ${mapping.color}`}>
        {mapping.icon}
        {roleName}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Elegante */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2rem] p-10 text-white shadow-2xl relative overflow-hidden">
          {/* Circulos decorativos de fondo */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-white/5 blur-3xl"></div>
          <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-60 h-60 rounded-full bg-emerald-500/10 blur-3xl"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2">Control de Roles</h1>
              <p className="text-slate-300 text-lg max-w-xl">Administra la jerarquía y permisos de cada miembro dentro del portal empresarial. Asigna roles desde administrador hasta operativos.</p>
            </div>
            <button 
              onClick={() => handleOpenModal()}
              className="mt-6 md:mt-0 flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-6 py-4 rounded-2xl shadow-lg hover:shadow-emerald-500/30 transition-all font-bold text-lg transform hover:-translate-y-1"
            >
              <FiUserPlus size={24} />
              Añadir Usuario
            </button>
          </div>
        </div>

        {/* Listado Principal - Cards Modernas */}
        {loading ? (
          <div className="flex justify-center p-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map(u => (
              <div key={u.id} className="group bg-white rounded-3xl p-6 shadow-sm border border-slate-100/60 hover:shadow-2xl hover:shadow-slate-200/50 transition-all duration-500 transform hover:-translate-y-1 relative overflow-hidden flex flex-col">
                
                {/* Degradado superior según activo/inactivo */}
                <div className={`absolute top-0 left-0 right-0 h-2 ${u.is_active ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-rose-400 to-red-500'}`}></div>

                <div className="flex justify-between items-start mb-6 mt-2">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-2xl font-black text-slate-700 shadow-inner">
                      {u.first_name[0]}{u.last_name[0]}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg leading-tight">{u.first_name} {u.last_name}</h3>
                      <p className="text-slate-500 text-sm font-medium">{u.position || 'Operador'}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 flex-1">
                  <div className="flex items-center text-sm text-slate-600 bg-slate-50 p-2 rounded-lg">
                    <FiMail className="mr-3 text-slate-400" />
                    <span className="truncate">{u.email}</span>
                  </div>
                  {(u.department || u.phone) && (
                    <div className="flex items-center justify-between text-sm text-slate-600 px-2">
                      <span className="flex items-center"><FiBriefcase className="mr-2 text-slate-400" /> {u.department || '-'}</span>
                      <span className="flex items-center"><FiPhone className="mr-2 text-slate-400" /> {u.phone || '-'}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-6 border-t border-slate-100 flex justify-between items-center bg-white">
                  <div>
                    {getRoleBadge(u.roles)}
                  </div>
                  
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <button 
                      onClick={() => handleOpenModal(u)}
                      className="p-2.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white rounded-xl transition-colors"
                      title="Administrar Perfil"
                    >
                      <FiEdit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(u.id)}
                      disabled={u.id === currentUser.id}
                      className="p-2.5 text-rose-600 bg-rose-50 hover:bg-rose-600 hover:text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Eliminar Acceso"
                    >
                      <FiTrash2 size={18} />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

        {/* Modal Premium con Glassmorphism */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex justify-center items-center p-4 bg-slate-900/40 backdrop-blur-md">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-white/20 relative animate-slide-up">
              
              <div className="bg-slate-50 px-8 py-6 border-b border-slate-100 flex justify-between items-center shrink-0">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    {editingUser ? 'Modificar Permisos' : 'Nuevo Colaborador'}
                  </h2>
                  <p className="text-slate-500 text-sm mt-1">Configura la identidad y jerarquía en el sistema.</p>
                </div>
                <button onClick={() => setShowModal(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition shadow-sm font-bold text-xl">
                  &times;
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Nombres</label>
                    <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none transition font-medium text-slate-700" value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Apellidos</label>
                    <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none transition font-medium text-slate-700" value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Correo Corporativo</label>
                  <div className="relative">
                    <FiMail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" />
                    <input required type="email" disabled={!!editingUser} className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none transition font-medium disabled:opacity-60" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                  </div>
                </div>

                {!editingUser && (
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Contraseña Temporal</label>
                    <input required type="password" placeholder="••••••••" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none transition font-medium" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                  </div>
                )}

                <div className="p-6 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                  <label className="block text-xs font-bold text-indigo-400 uppercase tracking-wider mb-3">Rol del Empleado (Permisos)</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className={`cursor-pointer p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${formData.role_id === '1' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
                      <input type="radio" className="hidden" name="role" value="1" checked={formData.role_id === '1'} onChange={() => setFormData({...formData, role_id: '1'})} />
                      <FiShield size={24} />
                      <span className="font-bold text-sm">Administrador</span>
                    </label>
                    
                    <label className={`cursor-pointer p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${formData.role_id === '2' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
                      <input type="radio" className="hidden" name="role" value="2" checked={formData.role_id === '2'} onChange={() => setFormData({...formData, role_id: '2'})} />
                      <FiBriefcase size={24} />
                      <span className="font-bold text-sm">Gerente</span>
                    </label>

                    <label className={`cursor-pointer p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${formData.role_id === '3' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
                      <input type="radio" className="hidden" name="role" value="3" checked={formData.role_id === '3'} onChange={() => setFormData({...formData, role_id: '3'})} />
                      <FiUserPlus size={24} />
                      <span className="font-bold text-sm">Operativo</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Área / Departamento</label>
                    <select className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none transition font-medium appearance-none" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})}>
                      <option value="">Selecciona Departamento...</option>
                      <option value="Ingeniería">Ingeniería</option>
                      <option value="Operaciones">Operaciones</option>
                      <option value="Mantenimiento">Mantenimiento</option>
                      <option value="Administración">Administración</option>
                      <option value="Ventas">Ventas</option>
                      <option value="Dirección">Dirección</option>
                      <option value="Recursos Humanos">Recursos Humanos</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Cargo Específico</label>
                    <input className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none transition font-medium" value={formData.position} onChange={e => setFormData({...formData, position: e.target.value})} placeholder="Ej: Ingeniero Solar" />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button type="button" onClick={() => setShowModal(false)} className="px-6 py-3 font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition">
                    Cancelar
                  </button>
                  <button type="submit" disabled={submitting} className="px-8 py-3 font-bold bg-slate-900 text-white rounded-xl shadow-lg hover:bg-slate-800 hover:shadow-xl transition-all transform hover:-translate-y-0.5 disabled:opacity-50">
                    {submitting ? 'Procesando...' : (editingUser ? 'Actualizar Roles' : 'Crear Acceso')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
