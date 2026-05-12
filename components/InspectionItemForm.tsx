import React, { useState, useRef } from 'react';
import { Camera, Upload, Loader2, AlertTriangle, Save, X, Image as ImageIcon, MapPin } from 'lucide-react';
import { InspectionItem, Severity } from '../types';
import { analyzeThermalImage } from '../services/geminiService';

interface Props {
  onSave: (item: InspectionItem) => void;
  onCancel: () => void;
}

export const InspectionItemForm: React.FC<Props> = ({ onSave, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [thermalImg, setThermalImg] = useState<string | null>(null);
  const [visualImg, setVisualImg] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<Partial<InspectionItem>>({
    title: '',
    location: '',
    description: '',
    possibleCause: '',
    recommendation: '',
    severity: Severity.LOW,
  });

  const fileInputRefThermal = useRef<HTMLInputElement>(null);
  const fileInputRefVisual = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'thermal' | 'visual') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      if (type === 'thermal') {
        setThermalImg(base64);
        // Trigger AI Analysis automatically upon upload if fields are empty
        if (!formData.description) {
          await runAnalysis(base64);
        }
      } else {
        setVisualImg(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const runAnalysis = async (image: string) => {
    setLoading(true);
    try {
      const result = await analyzeThermalImage(image);
      setFormData(prev => ({
        ...prev,
        title: result.title,
        description: result.description,
        possibleCause: result.possibleCause,
        recommendation: result.recommendation,
        severity: result.severity
      }));
    } catch (err) {
      alert("Erro na análise automática. Por favor preencha manualmente.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!thermalImg || !formData.title) {
      alert("Imagem térmica e título são obrigatórios.");
      return;
    }

    const newItem: InspectionItem = {
      id: Date.now().toString(),
      title: formData.title || 'Sem título',
      location: formData.location || '',
      thermalImage: thermalImg,
      visualImage: visualImg,
      description: formData.description || '',
      possibleCause: formData.possibleCause || '',
      recommendation: formData.recommendation || '',
      severity: formData.severity || Severity.LOW,
    };

    onSave(newItem);
  };

  const severityColors = {
    [Severity.LOW]: 'bg-green-100 text-green-800 border-green-300',
    [Severity.MEDIUM]: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    [Severity.HIGH]: 'bg-orange-100 text-orange-800 border-orange-300',
    [Severity.CRITICAL]: 'bg-red-100 text-red-800 border-red-300',
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6 border border-slate-200">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-slate-800">Novo Ponto de Inspeção</h3>
        <button onClick={onCancel} className="text-slate-500 hover:text-slate-700">
          <X size={24} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Location Input - Placed prominently near images */}
        <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Local / Identificação do Equipamento</label>
            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MapPin className="h-5 w-5 text-slate-400" />
                </div>
                <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                className="block w-full pl-10 rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="Ex: Sala de Máquinas - Motor M01"
                />
            </div>
        </div>

        {/* Image Upload Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Thermal Image */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Imagem Térmica *</label>
            <div 
              onClick={() => fileInputRefThermal.current?.click()}
              className={`border-2 border-dashed rounded-lg h-48 flex flex-col items-center justify-center cursor-pointer transition-colors ${thermalImg ? 'border-accent bg-slate-50' : 'border-slate-300 hover:border-accent hover:bg-slate-50'}`}
            >
              {thermalImg ? (
                <img src={thermalImg} alt="Thermal" className="h-full w-full object-contain rounded-lg" />
              ) : (
                <div className="text-center text-slate-400">
                  <Upload size={32} className="mx-auto mb-2" />
                  <p>Clique para carregar</p>
                  <p className="text-xs">(Câmera ou Galeria)</p>
                </div>
              )}
              <input 
                type="file" 
                accept="image/*" 
                ref={fileInputRefThermal} 
                onChange={(e) => handleImageUpload(e, 'thermal')} 
                className="hidden" 
              />
            </div>
            {thermalImg && (
               <button 
                 type="button"
                 onClick={() => runAnalysis(thermalImg)}
                 disabled={loading}
                 className="w-full py-2 bg-indigo-600 text-white rounded-md flex items-center justify-center gap-2 hover:bg-indigo-700 transition text-sm"
               >
                 {loading ? <Loader2 className="animate-spin" size={16} /> : <Camera size={16} />}
                 Reanalisar com IA
               </button>
            )}
          </div>

          {/* Visual Image */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Foto Digital (Local)</label>
            <div 
              onClick={() => fileInputRefVisual.current?.click()}
              className={`border-2 border-dashed rounded-lg h-48 flex flex-col items-center justify-center cursor-pointer transition-colors ${visualImg ? 'border-slate-400 bg-slate-50' : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'}`}
            >
              {visualImg ? (
                <img src={visualImg} alt="Visual" className="h-full w-full object-contain rounded-lg" />
              ) : (
                <div className="text-center text-slate-400">
                  <ImageIcon size={32} className="mx-auto mb-2" />
                  <p>Clique para carregar</p>
                </div>
              )}
              <input 
                type="file" 
                accept="image/*" 
                ref={fileInputRefVisual} 
                onChange={(e) => handleImageUpload(e, 'visual')} 
                className="hidden" 
              />
            </div>
          </div>
        </div>

        {/* Details Form */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Título do Problema</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="Ex: Sobreaquecimento fase A"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Severidade</label>
                <div className="flex gap-2">
                    {Object.values(Severity).map((level) => (
                        <button
                            key={level}
                            type="button"
                            onClick={() => setFormData({...formData, severity: level})}
                            className={`flex-1 py-2 px-2 rounded text-xs font-bold border transition-all ${formData.severity === level ? severityColors[level] + ' ring-2 ring-offset-1 ring-slate-400' : 'bg-white text-slate-500 border-slate-200'}`}
                        >
                            {level}
                        </button>
                    ))}
                </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Descrição Técnica</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="Descreva o que está sendo observado..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Causa Provável</label>
              <input
                type="text"
                value={formData.possibleCause}
                onChange={(e) => setFormData({...formData, possibleCause: e.target.value})}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Recomendação</label>
              <input
                type="text"
                value={formData.recommendation}
                onChange={(e) => setFormData({...formData, recommendation: e.target.value})}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="mr-3 px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 font-medium"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-accent text-white rounded-md hover:bg-sky-600 font-medium flex items-center"
          >
            <Save size={18} className="mr-2" />
            Salvar Ponto
          </button>
        </div>
      </form>
    </div>
  );
};