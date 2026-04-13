import React, { useEffect, useState } from 'react';
import contentService from '../services/contentService';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { FiFileText, FiPlus, FiEdit3, FiTrash2, FiBookOpen, FiX, FiClock } from 'react-icons/fi';
import { format } from 'date-fns';

export default function ContentsPage() {
  const { user } = useAuthStore();
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [showModal, setShowModal] = useState(false);
  const [showReadModal, setShowReadModal] = useState(false);
  
  const [activeContent, setActiveContent] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ title: '', category: 'General', body: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  // Robust Role Check
  const hasRole = (roleNames) => {
    if (!user || !user.roles) return false;
    return user.roles.some(r => {
      if (typeof r === 'string') return roleNames.includes(r.toLowerCase());
      return roleNames.includes(r.name?.toLowerCase());
    });
  };
  
  const canCreate = hasRole(['admin', 'manager']);
  const canEdit = hasRole(['admin', 'manager']);
  const canDelete = hasRole(['admin']);

  const fetchContents = () => {
    setLoading(true);
    contentService.getContents()
      .then(data => {
        setContents(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching contents:', err);
        setError('Error al cargar contenidos.');
        setContents([]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchContents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canCreate && !canEdit) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await contentService.updateContent(editingId, formData);
        toast.success('Contenido actualizado');
      } else {
        await contentService.createContent(formData);
        toast.success('Contenido publicado');
      }
      setShowModal(false);
      setEditingId(null);
      setFormData({ title: '', category: 'General', body: '', description: '' });
      fetchContents();
    } catch (err) {
      console.error('Error saving content:', err);
      toast.error('Error al guardar');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (content) => {
    setEditingId(content.id);
    setFormData({
      title: content.title,
      category: content.category || 'General',
      body: content.body || '',
      description: content.description || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!canDelete) return;
    if (window.confirm('¿Confirmas la eliminación permanente de este recurso?')) {
      try {
        await contentService.deleteContent(id);
        toast.success('Contenido eliminado');
        fetchContents();
      } catch (err) {
        console.error('Error deleting content:', err);
        toast.error('Error al eliminar');
      }
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormData({ title: '', category: 'General', body: '', description: '' });
    setShowModal(true);
  };

  const openReadModal = (content) => {
    setActiveContent(content);
    setShowReadModal(true);
  };

  const getCategoryColor = (category) => {
    switch (category?.toLowerCase()) {
      case 'tutorial': return 'bg-cyan-500/10 text-cyan-600 border-cyan-500/20';
      case 'noticia': return 'bg-fuchsia-500/10 text-fuchsia-600 border-fuchsia-500/20';
      case 'documentación': return 'bg-violet-500/10 text-violet-600 border-violet-500/20';
      default: return 'bg-sky-500/10 text-sky-600 border-sky-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Elegante */}
        <div className="bg-gradient-to-tr from-sky-800 to-indigo-900 rounded-[2rem] p-10 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-24 -mt-24 w-96 h-96 rounded-full bg-white/5 blur-3xl"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2">Biblioteca de Conocimiento</h1>
              <p className="text-sky-100 text-lg max-w-2xl">Descubre guías, manuales y noticias operativas del portal. {!canCreate && "Puedes consultar libremente los recursos disponibles."}</p>
            </div>
            {canCreate && (
              <button 
                onClick={openCreateModal} 
                className="mt-6 md:mt-0 flex items-center gap-2 bg-sky-400 hover:bg-sky-300 text-slate-900 px-6 py-4 rounded-2xl shadow-lg transition-transform focus:outline-none focus:ring-4 focus:ring-sky-300 focus:ring-offset-2 focus:ring-offset-indigo-900 font-bold text-lg transform hover:-translate-y-1"
              >
                <FiPlus size={24} />
                Publicar Artículo
              </button>
            )}
          </div>
        </div>

        {/* Content Board */}
        {loading ? (
          <div className="flex justify-center p-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div></div>
        ) : error ? (
          <div className="p-8 text-center text-rose-500 font-bold bg-rose-50 rounded-2xl">{error}</div>
        ) : contents.length === 0 ? (
          <div className="text-center py-24 bg-white/50 backdrop-blur-sm rounded-3xl border border-slate-100">
            <FiFileText size={64} className="mx-auto text-slate-300 mb-4" />
            <h3 className="text-2xl font-bold text-slate-600">Sin contenidos aún</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {contents.map(c => (
              <div 
                key={c.id} 
                className="group bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:shadow-xl hover:border-slate-200 transition-all duration-300 transform hover:-translate-y-1 flex flex-col focus-within:ring-4 focus-within:ring-sky-500 focus-within:border-sky-500"
              >
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-lg border ${getCategoryColor(c.category)}`}>
                    {c.category || 'General'}
                  </span>
                  
                  {/* Acciones de Autor */}
                  {(canEdit || canDelete) && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {canEdit && (
                        <button onClick={() => handleEdit(c)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition focus:outline-none focus:ring-2 focus:ring-indigo-500" title="Editar">
                          <FiEdit3 size={18} />
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => handleDelete(c.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition focus:outline-none focus:ring-2 focus:ring-rose-500" title="Eliminar">
                          <FiTrash2 size={18} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="text-xl font-bold text-slate-800 mb-2 line-clamp-2 leading-tight group-hover:text-indigo-600 transition-colors">
                    {c.title}
                  </h3>
                  <p className="text-slate-500 text-sm mb-6 line-clamp-3 leading-relaxed">
                    {c.description || c.body.replace(/<[^>]*>?/gm, '').substring(0, 150) + '...'}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-5 mt-4 flex justify-between items-center bg-white">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Publicado por</span>
                    <span className="text-sm font-semibold text-slate-700 truncate max-w-[120px]">{c.author_name || 'Sistema'}</span>
                  </div>
                  
                  <button 
                    onClick={() => openReadModal(c)}
                    className="flex items-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-4 py-2 rounded-xl transition-colors text-sm font-bold shadow-md focus:outline-none focus:ring-4 focus:ring-indigo-400"
                  >
                    <FiBookOpen />
                    Leer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal de LECTURA */}
        {showReadModal && activeContent && (
          <div className="fixed inset-0 z-[60] flex justify-center items-center p-0 md:p-6 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
            <div className="bg-white md:rounded-[2rem] w-full h-full md:h-auto md:max-h-[85vh] max-w-4xl flex flex-col shadow-2xl relative overflow-hidden animate-slide-up pb-10 md:pb-0">
              
              <div className="sticky top-0 bg-white/90 backdrop-blur-md px-8 py-4 border-b border-slate-100 flex justify-between items-center z-10">
                <div className="flex gap-3">
                  <span className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-lg border ${getCategoryColor(activeContent.category)}`}>
                    {activeContent.category}
                  </span>
                  <span className="flex items-center text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
                    <FiClock className="mr-1" /> {format(new Date(activeContent.created_at || new Date()), 'dd MMM yyyy')}
                  </span>
                </div>
                <button onClick={() => setShowReadModal(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition focus:outline-none focus:ring-4 focus:ring-slate-300 text-xl">
                  <FiX />
                </button>
              </div>
              
              <div className="overflow-y-auto px-8 py-10 md:px-14">
                <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-6 leading-tight">
                  {activeContent.title}
                </h1>
                
                {activeContent.description && (
                  <p className="text-xl text-slate-500 mb-10 font-medium leading-relaxed border-l-4 border-indigo-500 pl-4">
                    {activeContent.description}
                  </p>
                )}

                <div className="prose prose-slate prose-lg max-w-none text-slate-700 whitespace-pre-wrap leading-loose">
                  {activeContent.body}
                </div>

                <div className="mt-14 pt-8 border-t border-slate-100 flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-xl">
                    {activeContent.author_name ? activeContent.author_name[0] : 'S'}
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 font-bold uppercase tracking-widest mb-1">Autor / Responsable</p>
                    <p className="font-bold text-slate-800 text-lg">{activeContent.author_name || 'Sistema'}</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Modal CREAR/EDITAR (Solo Admins) */}
        {showModal && canCreate && (
          <div className="fixed inset-0 z-50 flex justify-center items-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-3xl overflow-hidden animate-slide-up border border-slate-200">
              
              <div className="bg-slate-50 px-8 py-5 border-b border-slate-100 flex justify-between items-center">
                 <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                  <span className="bg-indigo-600 text-white p-2 rounded-xl"><FiEdit3 size={20} /></span>
                  {editingId ? 'Editar Contenido' : 'Crear Documentación'}
                </h2>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 bg-white shadow-sm p-2 rounded-full focus:outline-none focus:ring-4 focus:ring-slate-300">
                  <FiX size={20} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-8 pb-10 space-y-6 max-h-[80vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Título Principal</label>
                  <input required className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-bold text-slate-800 text-lg" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="Ej: Protocolos de Seguridad 2026..." />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Categoría</label>
                    <div className="relative">
                       <select className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium appearance-none" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                        <option value="General">General</option>
                        <option value="Tutorial">Tutorial / Guía</option>
                        <option value="Noticia">Anuncio Institucional</option>
                        <option value="Documentación">Documentación Técnica</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Descripción (Destacado)</label>
                    <input className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium text-slate-700" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Breve extracto visible..." />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Cuerpo del Contenido</label>
                  <textarea required rows="10" className="w-full px-5 py-5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition font-medium text-slate-700 leading-relaxed resize-y" value={formData.body} onChange={e => setFormData({...formData, body: e.target.value})} placeholder="Redacta todo el texto aquí..."></textarea>
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                  <button type="button" onClick={() => setShowModal(false)} className="px-6 py-3 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition focus:outline-none focus:ring-4 focus:ring-slate-300" disabled={submitting}>
                    Cancelar
                  </button>
                  <button type="submit" className="px-8 py-3 rounded-xl bg-indigo-600 text-white font-bold shadow-lg hover:bg-indigo-700 transition focus:outline-none focus:ring-4 focus:ring-indigo-400 disabled:opacity-50" disabled={submitting}>
                    {submitting ? 'Procesando...' : (editingId ? 'Guardar Cambios' : 'Publicar Ahora')}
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
