import React, { useState, useEffect } from 'react';
import clientService from '../services/clientService';
import toast from 'react-hot-toast';
import { FiUsers, FiMail, FiPhone, FiMapPin, FiBriefcase, FiPlus, FiX } from 'react-icons/fi';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', address: '', client_type: 'Empresa' });

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const data = await clientService.getClients();
      setClients(data);
    } catch (error) {
      toast.error('Error al cargar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await clientService.createClient(formData);
      toast.success('Cliente registrado exitosamente');
      setShowModal(false);
      setFormData({ name: '', email: '', phone: '', address: '', client_type: 'Empresa' });
      fetchClients();
    } catch (error) {
      toast.error('Error al registrar el cliente');
    }
  };

  const getClientTypeColor = (type) => {
    switch (type?.toLowerCase()) {
      case 'corporativo':
      case 'empresa': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'gobierno': return 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200';
      case 'privado': return 'bg-amber-100 text-amber-800 border-amber-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Elegante */}
        <div className="bg-gradient-to-tr from-emerald-800 to-teal-900 rounded-[2rem] p-10 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-32 -mt-32 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2">Cartera de Clientes</h1>
              <p className="text-emerald-100 text-lg max-w-2xl">Gestión de contactos CRM para contratos de energía renovable.</p>
            </div>
            <button 
              onClick={() => setShowModal(true)} 
              className="mt-6 md:mt-0 flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-teal-950 px-6 py-4 rounded-2xl shadow-lg transition-transform focus:outline-none focus:ring-4 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-teal-900 font-bold text-lg transform hover:-translate-y-1"
            >
              <FiPlus size={24} />
              Añadir Cliente
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div></div>
        ) : clients.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <FiUsers size={64} className="mx-auto text-slate-300 mb-4" />
            <h3 className="text-2xl font-bold text-slate-600">No hay clientes en el sistema</h3>
            <p className="text-slate-400">Comienza añadiendo contactos clave a tu CRM.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map(client => (
              <div key={client.id} className="group bg-white rounded-3xl p-6 shadow-sm hover:shadow-xl border border-slate-100 transition-all duration-300 transform hover:-translate-y-1 relative focus-within:ring-4 focus-within:ring-teal-500">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-teal-50 text-teal-700 rounded-2xl flex items-center justify-center text-xl font-black shadow-inner border border-teal-100">
                       {client.name[0]?.toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-800 leading-tight">{client.name}</h3>
                      <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md border ${getClientTypeColor(client.client_type)}`}>
                        {client.client_type}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-sm bg-slate-50 p-2 rounded-lg text-slate-600 border border-slate-100">
                    <FiMail className="mr-3 text-slate-400 shrink-0" />
                    <span className="truncate">{client.email || 'Sin correo registrado'}</span>
                  </div>
                  <div className="flex items-center text-sm bg-slate-50 p-2 rounded-lg text-slate-600 border border-slate-100">
                    <FiPhone className="mr-3 text-slate-400 shrink-0" />
                    <span className="truncate">{client.phone || 'Sin número'}</span>
                  </div>
                  <div className="flex items-start text-sm bg-slate-50 p-2 rounded-lg text-slate-600 border border-slate-100 h-16">
                    <FiMapPin className="mr-3 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{client.address || 'Sin dirección física'}</span>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex justify-between items-center bg-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="text-sm font-bold text-teal-600 hover:text-teal-800 transition px-3 py-1 bg-teal-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600">Ver Proyectos Asignados</button>
                  <button className="text-slate-400 hover:text-slate-600 transition p-2 focus:outline-none focus:ring-2 focus:ring-slate-400"><FiBriefcase size={18}/></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal Crear Cliente */}
        {showModal && (
          <div className="fixed inset-0 z-[60] flex justify-center items-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
             <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-slate-200 animate-slide-up">
               
               <div className="bg-slate-50 px-8 py-5 border-b border-slate-100 flex justify-between items-center shrink-0">
                 <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                  Registro de Contacto CRM
                </h2>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 bg-white shadow-sm p-2 rounded-full focus:outline-none focus:ring-4 focus:ring-slate-300"><FiX size={20}/></button>
              </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Razón Social / Nombre</label>
                  <input required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition font-bold text-slate-800" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ej: EcoEnergías S.A..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Correo Corporativo</label>
                  <div className="relative">
                     <FiMail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" />
                     <input type="email" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition font-medium" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Teléfono de Contato</label>
                   <div className="relative">
                     <FiPhone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" />
                     <input className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition font-medium" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Dirección Física</label>
                   <div className="relative">
                     <FiMapPin className="absolute left-4 top-4 text-slate-400" />
                     <textarea rows="2" className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition font-medium resize-y" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Dirección principal..." />
                  </div>
                </div>
                <div className="md:col-span-2 p-5 bg-teal-50/50 border border-teal-100 rounded-2xl">
                  <label className="block text-xs font-bold text-teal-600 uppercase mb-3">Naturaleza Comercial</label>
                  <select required className="w-full px-5 py-3.5 bg-white border border-teal-200 rounded-xl focus:ring-4 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition font-bold text-slate-700 shadow-sm appearance-none" value={formData.client_type} onChange={e => setFormData({...formData, client_type: e.target.value})}>
                    <option value="Empresa">Corporativo / Empresa Privada</option>
                    <option value="Gobierno">Entidades Gubernamentales</option>
                    <option value="Privado">Contratistas y Privados</option>
                  </select>
                </div>
              </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => setShowModal(false)} className="px-6 py-3 font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition focus:outline-none focus:ring-4 focus:ring-slate-300">Cancelar</button>
                  <button type="submit" className="px-8 py-3 bg-teal-600 text-white font-bold rounded-xl shadow-lg hover:bg-teal-700 transition focus:outline-none focus:ring-4 focus:ring-teal-400">Matricular Cliente</button>
                </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
