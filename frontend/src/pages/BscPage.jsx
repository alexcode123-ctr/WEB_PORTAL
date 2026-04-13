import React, { useState, useEffect } from 'react';
import bscService from '../services/bscService';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { FiTarget, FiTrendingUp, FiTrendingDown, FiPieChart, FiPlus, FiX, FiTrash2 } from 'react-icons/fi';

export default function BscPage() {
  const { user } = useAuthStore();
  const [perspectives, setPerspectives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showValueModal, setShowValueModal] = useState(false);
  
  const [formData, setFormData] = useState({ name: '', description: '', perspective_id: '', unit: '', baseline: '', target: '' });
  const [valueData, setValueData] = useState({ indicator_id: '', current_value: '', notes: '' });

  const hasRole = (roleNames) => {
    if (!user || !user.roles) return false;
    return user.roles.some(r => {
      if (typeof r === 'string') return roleNames.includes(r.toLowerCase());
      return roleNames.includes(r.name?.toLowerCase());
    });
  };
  const isAdmin = hasRole(['admin']);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const data = await bscService.getPerspectives();
      setPerspectives(data);
      if (data.length > 0 && !activeTab) {
        setActiveTab(data[0].id);
      }
    } catch (error) {
      toast.error('Error al cargar BSC');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateIndicator = async (e) => {
    e.preventDefault();
    try {
      await bscService.createIndicator(formData);
      toast.success('Marco estratégico actualizado');
      setShowModal(false);
      setFormData({ name: '', description: '', perspective_id: '', unit: '', baseline: '', target: '' });
      fetchData();
    } catch (error) {
      toast.error('Error al crear métrica');
    }
  };

  const handleRecordValue = async (e) => {
    e.preventDefault();
    try {
      await bscService.recordValue(valueData);
      toast.success('KPI Registrado Exitosamente');
      setShowValueModal(false);
      setValueData({ indicator_id: '', current_value: '', notes: '' });
      fetchData();
    } catch (error) {
      toast.error('Fallo al registrar valor');
    }
  };

  const openValueModal = (ind) => {
    setValueData({ indicator_id: ind.id, current_value: '', notes: '' });
    setShowValueModal(true);
  };

  const handleDeleteIndicator = async (id) => {
    if (window.confirm('¿Eliminar este indicador permanentemente? Se perderá el historial.')) {
      try {
        await bscService.deleteIndicator(id);
        toast.success('Indicador eliminado');
        fetchData();
      } catch (error) {
        toast.error('Error al eliminar');
      }
    }
  };

  const getStatusVisuals = (status) => {
    switch(status?.toLowerCase()) {
      case 'verde': return { bg: 'bg-emerald-500', rings: 'ring-emerald-500/30 text-emerald-600', gradient: 'from-emerald-400 to-teal-500' };
      case 'amarillo': return { bg: 'bg-amber-500', rings: 'ring-amber-500/30 text-amber-600', gradient: 'from-amber-400 to-yellow-500' };
      case 'rojo': return { bg: 'bg-rose-500', rings: 'ring-rose-500/30 text-rose-600', gradient: 'from-rose-400 to-red-500' };
      default: return { bg: 'bg-slate-300', rings: 'ring-slate-300/30 text-slate-500', gradient: 'from-slate-300 to-slate-400' };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Elegante */}
        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-[2rem] p-10 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2">Balanced Scorecard</h1>
              <p className="text-slate-300 text-lg max-w-2xl">Visualiza los KPIs del portal clasificados por perspectivas estratégicas.</p>
            </div>
            {isAdmin && (
              <button 
                onClick={() => setShowModal(true)} 
                className="mt-6 md:mt-0 flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-6 py-4 rounded-2xl shadow-lg transition-transform focus:outline-none focus:ring-4 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-900 font-bold text-lg transform hover:-translate-y-1"
              >
                <FiPlus size={24} />
                Crear Métrica
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div></div>
        ) : perspectives.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <FiPieChart size={64} className="mx-auto text-slate-300 mb-4" />
            <h3 className="text-2xl font-bold text-slate-600">No hay configuración BSC</h3>
            <p className="text-slate-400">Pide a un Administrador que corra los "seeds" de la base de datos.</p>
          </div>
        ) : (
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col">
            
            {/* Tabs Navegación (Pro) */}
            <div className="flex overflow-x-auto hide-scrollbar bg-slate-50/50 border-b border-slate-100 px-6 pt-4">
              {perspectives.map(p => (
                <button
                  key={p.id}
                  className={`px-6 py-4 font-bold text-sm transition-all focus:outline-none whitespace-nowrap border-b-4 ${activeTab === p.id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}
                  onClick={() => setActiveTab(p.id)}
                >
                  {p.name.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Content Board */}
            <div className="p-8 bg-white min-h-[500px]">
              {perspectives.find(p => p.id === activeTab)?.indicators?.length === 0 ? (
                <div className="text-center text-slate-400 pt-20">
                  Aún no hay KPIs definidos bajo la perspectiva "{perspectives.find(p => p.id === activeTab)?.name}".
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                  {perspectives.find(p => p.id === activeTab)?.indicators?.map(ind => {
                    const visuals = getStatusVisuals(ind.status);
                    
                    // Cálculo de barra de progreso visual simple (respecto a target)
                    let progressPct = 0;
                    if (ind.target && Number(ind.target) !== 0 && ind.current_value) {
                       progressPct = Math.min((Number(ind.current_value) / Number(ind.target)) * 100, 100);
                    }
                    
                    return (
                      <div key={ind.id} className="group flex flex-col bg-slate-50 rounded-3xl p-6 border border-slate-100 hover:shadow-xl hover:border-slate-200 transition-all duration-300">
                        
                        <div className="flex justify-between items-start mb-4">
                          <h3 className="text-xl font-bold text-slate-800 leading-tight pr-4">{ind.name}</h3>
                          <div className="flex items-center gap-3">
                            {isAdmin && !String(ind.id).startsWith('auto-') && (
                              <button onClick={() => handleDeleteIndicator(ind.id)} className="text-slate-300 hover:text-rose-500 transition-colors p-1" title="Eliminar Indicador">
                                <FiTrash2 size={18} />
                              </button>
                            )}
                            <div className={`shrink-0 w-5 h-5 rounded-full shadow-inner ring-4 ${visuals.bg} ${visuals.rings}`}></div>
                          </div>
                        </div>
                        
                        <p className="text-sm text-slate-500 mb-6 flex-1">{ind.description}</p>
                        
                        {/* Progress Bar (Visual Ratio vs Target) */}
                        <div className="mb-6">
                           <div className="flex justify-between text-xs font-bold text-slate-400 mb-2 uppercase tracking-wide">
                             <span>Progreso</span>
                             <span>{Math.round(progressPct)}%</span>
                           </div>
                           <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden shadow-inner">
                              <div className={`h-full rounded-full bg-gradient-to-r ${visuals.gradient} transition-all duration-1000`} style={{ width: `${progressPct}%` }}></div>
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-6">
                          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-col justify-center items-center">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Línea Base</span>
                            <span className="text-lg font-bold text-slate-700">{ind.baseline} <span className="text-xs text-slate-400">{ind.unit}</span></span>
                          </div>
                          <div className="bg-indigo-50 rounded-2xl p-4 shadow-sm border border-indigo-100 flex flex-col justify-center items-center">
                            <span className="flex items-center text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">
                              <FiTarget className="mr-1"/> Meta
                            </span>
                            <span className="text-lg font-bold text-indigo-700">{ind.target} <span className="text-xs text-indigo-400">{ind.unit}</span></span>
                          </div>
                        </div>

                        <div className="flex justify-between items-end bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Valor Actual</p>
                            <p className="text-3xl font-extrabold text-slate-800">
                              {ind.current_value !== null ? ind.current_value : '--'}
                            </p>
                            
                            {ind.gap !== null && (
                              <p className={`text-sm font-bold flex items-center mt-1 ${ind.gap >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {ind.gap > 0 ? <FiTrendingUp className="mr-1" /> : <FiTrendingDown className="mr-1"/>} 
                                Brecha: {ind.gap}
                              </p>
                            )}
                          </div>
                          {String(ind.id).startsWith('auto-') ? (
                            <div className="bg-slate-100 text-slate-400 font-bold px-4 py-2 rounded-xl text-sm border border-slate-200">
                              Automático
                            </div>
                          ) : (
                            <button 
                              onClick={() => openValueModal(ind)}
                              className="bg-slate-900 text-white font-bold px-4 py-2 rounded-xl text-sm hover:bg-indigo-600 transition-colors shadow-md focus:outline-none focus:ring-4 focus:ring-indigo-400"
                            >
                              Registrar
                            </button>
                          )}
                        </div>

                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal Crear Indicador */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex justify-center items-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col border border-slate-200 animate-slide-up overflow-hidden">
              <div className="bg-slate-50 px-8 py-5 border-b border-slate-100 flex justify-between items-center shrink-0">
                 <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                  Nueva Métrica (KPI)
                </h2>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 bg-white shadow-sm p-2 rounded-full focus:outline-none focus:ring-4 focus:ring-slate-300"><FiX size={20}/></button>
              </div>

              <form onSubmit={handleCreateIndicator} className="p-8 space-y-6 overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Nombre de Indicador</label>
                  <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-bold" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ej: Reducción de CO2..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Asignar a Perspectiva</label>
                  <select required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium appearance-none" value={formData.perspective_id} onChange={e => setFormData({...formData, perspective_id: e.target.value})}>
                    <option value="">Selecciona...</option>
                    {perspectives.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Unidad de Medición</label>
                  <input required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium" value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} placeholder="Ej: %, Toneladas, $" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Línea Base (Inicio)</label>
                    <input type="number" step="0.01" required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium" value={formData.baseline} onChange={e => setFormData({...formData, baseline: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-indigo-500 uppercase mb-2">Valor Meta a Alcanzar</label>
                    <input type="number" step="0.01" required className="w-full px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-bold text-indigo-700" value={formData.target} onChange={e => setFormData({...formData, target: e.target.value})} />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                  <button type="button" onClick={() => setShowModal(false)} className="px-6 py-3 font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition">Cancelar</button>
                  <button type="submit" className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 transition">Atar a Perspectiva</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Registrar Valor */}
        {showValueModal && (
          <div className="fixed inset-0 z-[60] flex justify-center items-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm border border-slate-200 animate-slide-up overflow-hidden">
               <div className="bg-emerald-50 px-6 py-5 border-b border-emerald-100 flex justify-between items-center">
                 <h2 className="text-xl font-bold text-emerald-800">Cargar Medición</h2>
                 <button onClick={() => setShowValueModal(false)} className="text-emerald-500 hover:text-emerald-700 font-bold text-xl">&times;</button>
               </div>
               
              <form onSubmit={handleRecordValue} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 text-center">Desempeño Actual</label>
                  <input type="number" step="0.01" required className="w-full px-4 py-4 bg-slate-50 border-2 border-emerald-200 rounded-2xl focus:bg-white focus:border-emerald-500 focus:ring-0 outline-none transition font-black text-4xl text-center text-slate-800" value={valueData.current_value} onChange={e => setValueData({...valueData, current_value: e.target.value})} autoFocus placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Análisis de la medición</label>
                  <textarea className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 outline-none transition font-medium" rows="3" value={valueData.notes} onChange={e => setValueData({...valueData, notes: e.target.value})} placeholder="Comentarios opcionales..."></textarea>
                </div>
                
                <button type="submit" className="w-full py-4 bg-emerald-500 text-white font-bold text-lg rounded-xl shadow-lg hover:bg-emerald-600 transition mt-2">Guardar KPI</button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
