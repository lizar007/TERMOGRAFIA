
import React, { useState, useRef } from 'react';
import { Camera, Upload, Loader2, AlertTriangle, Save, X, Image as ImageIcon, MapPin, Sparkles, Thermometer, Info } from 'lucide-react';
import { InspectionItem, Severity } from '../types';
import { analyzeThermalImage } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onSave: (item: InspectionItem) => void;
  onCancel: () => void;
}

export const InspectionItemForm: React.FC<Props> = ({ onSave, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'images' | 'details'>('images');
  const [thermalImg, setThermalImg] = useState<string | null>(null);
  const [visualImg, setVisualImg] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<Partial<InspectionItem>>({
    title: '',
    location: '',
    description: '',
    possibleCause: '',
    recommendation: '',
    severity: Severity.LOW,
    temperatureMax: 25,
    temperatureRef: 20,
    deltaT: 5,
    emissivity: 0.95,
    reflectedTemp: 22,
    distance: 1.0,
    ambientTemp: 22,
    humidity: 50,
    loadPercent: 100,
  });

  const updateTechnicalField = (field: keyof InspectionItem, value: number) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Auto recalculate deltaT if temps change
      if (field === 'temperatureMax' || field === 'temperatureRef') {
        const max = field === 'temperatureMax' ? value : (prev.temperatureMax || 0);
        const ref = field === 'temperatureRef' ? value : (prev.temperatureRef || 0);
        newData.deltaT = Number((max - ref).toFixed(1));
      }
      
      return newData;
    });
  };

  const fileInputRefThermal = useRef<HTMLInputElement>(null);
  const fileInputRefVisual = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'thermal' | 'visual') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      let base64 = reader.result as string;
      
      // Se for a foto digital, reduzimos o tamanho em 70% (resolução e qualidade) para economizar banco de dados
      if (type === 'visual') {
        base64 = await resizeImage(base64, 800, 600, 0.7);
      }

      if (type === 'thermal') {
        setThermalImg(base64);
        // Instant check - move to details if AI finishes or set loading
        await runAnalysis(base64);
      } else {
        setVisualImg(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const resizeImage = (base64Str: string, maxWidth: number, maxHeight: number, quality: number): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
    });
  };

  const runAnalysis = async (image: string) => {
    setLoading(true);
    try {
      const result = await analyzeThermalImage(image);
      setFormData(prev => {
        const newData = {
          ...prev,
          title: result.title,
          description: result.description,
          possibleCause: result.possibleCause,
          recommendation: result.recommendation,
          severity: result.severity as Severity
        };

        // Update technical fields if suggested by AI
        if (result.temperatureMax) newData.temperatureMax = result.temperatureMax;
        if (result.temperatureRef) newData.temperatureRef = result.temperatureRef;
        if (result.emissivity) newData.emissivity = result.emissivity;

        // Recalculate DeltaT
        const max = newData.temperatureMax || 0;
        const ref = newData.temperatureRef || 0;
        newData.deltaT = Number((max - ref).toFixed(1));

        return newData;
      });
      // Auto-switch to details after AI analysis
      setTimeout(() => setActiveTab('details'), 500);
    } catch (err) {
      console.error("AI Analysis failed", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!thermalImg || !formData.title) {
      alert("A imagem térmica e o título são obrigatórios para salvar o ponto.");
      return;
    }

    const newItem: InspectionItem = {
      id: `item-${Date.now()}`,
      title: formData.title || 'Inspeção sem título',
      location: formData.location || '',
      thermalImage: thermalImg,
      visualImage: visualImg,
      description: formData.description || '',
      possibleCause: formData.possibleCause || '',
      recommendation: formData.recommendation || '',
      severity: formData.severity || Severity.LOW,
      temperatureMax: formData.temperatureMax || 0,
      temperatureRef: formData.temperatureRef || 0,
      deltaT: formData.deltaT || 0,
      emissivity: formData.emissivity || 0.95,
      reflectedTemp: formData.reflectedTemp || 22,
      distance: formData.distance || 1,
      ambientTemp: formData.ambientTemp || 22,
      humidity: formData.humidity || 50,
      loadPercent: formData.loadPercent,
    };

    onSave(newItem);
  };

  const severityStyles = {
    [Severity.LOW]: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20',
    [Severity.MEDIUM]: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20',
    [Severity.HIGH]: 'bg-orange-50 text-orange-700 border-orange-200 ring-orange-500/20',
    [Severity.CRITICAL]: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/20',
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
      />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-4xl bg-white rounded-[40px] shadow-2xl flex flex-col md:flex-row overflow-hidden max-h-[90vh]"
      >
        {/* Left Side: Image Preview & Stats */}
        <div className="w-full md:w-2/5 bg-slate-900 p-8 flex flex-col border-r border-white/5">
           <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl">
                <Thermometer size={20} />
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">Captura de Ponto</h3>
           </div>

           <div className="flex-1 space-y-6">
              <div className="space-y-4">
                 <div 
                  onClick={() => fileInputRefThermal.current?.click()}
                  className="aspect-square bg-slate-800 rounded-3xl border-2 border-dashed border-slate-700 hover:border-sky-500 hover:bg-slate-800/80 transition-all flex flex-col items-center justify-center cursor-pointer group overflow-hidden relative shadow-inner"
                 >
                    {thermalImg ? (
                      <>
                        <img src={thermalImg} alt="Thermal" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                           <Upload className="text-white" size={32} />
                        </div>
                      </>
                    ) : (
                      <div className="text-center px-4">
                        <Camera className="text-slate-600 mb-2 mx-auto group-hover:text-sky-500 group-hover:scale-110 transition-all" size={40} />
                        <p className="text-slate-400 font-bold text-sm">Imagem Térmica</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Obrigatório</p>
                      </div>
                    )}
                    <input ref={fileInputRefThermal} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'thermal')} className="hidden" />
                 </div>

                 <div 
                  onClick={() => fileInputRefVisual.current?.click()}
                  className="aspect-[4/3] bg-slate-800 rounded-3xl border-2 border-dashed border-slate-700 hover:border-slate-500 transition-all flex flex-col items-center justify-center cursor-pointer group overflow-hidden relative shadow-inner"
                 >
                    {visualImg ? (
                      <>
                        <img src={visualImg} alt="Visual" className="w-full h-full object-cover font-bold" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                           <Upload className="text-white" size={24} />
                        </div>
                      </>
                    ) : (
                      <div className="text-center">
                        <ImageIcon className="text-slate-600 mb-1 mx-auto group-hover:text-slate-400 transition-colors" size={24} />
                        <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest">Foto Digital</p>
                      </div>
                    )}
                    <input ref={fileInputRefVisual} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'visual')} className="hidden" />
                 </div>
              </div>

              {loading && (
                <div className="bg-sky-500/10 border border-sky-500/20 rounded-2xl p-4 flex items-center gap-4 animate-pulse">
                   <div className="p-2 bg-sky-500 text-white rounded-lg">
                      <Sparkles size={18} className="animate-spin" />
                   </div>
                   <div className="text-xs">
                      <p className="font-bold text-sky-400">Análise Inteligente...</p>
                      <p className="text-slate-500">Aguarde a IA processar a imagem.</p>
                   </div>
                </div>
              )}
           </div>

           <div className="pt-8 mt-auto text-slate-500 text-[10px] uppercase font-bold tracking-widest flex items-center gap-2">
              <Info size={12} />
              Assegure boa luminosidade para fotos digitais.
           </div>
        </div>

        {/* Right Side: Form Details */}
        <div className="flex-1 flex flex-col bg-white overflow-hidden">
           <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <nav className="flex gap-4">
                 <button 
                  onClick={() => setActiveTab('images')}
                  className={`text-sm font-bold pb-2 border-b-2 transition-all ${activeTab === 'images' ? 'border-sky-500 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                 >
                   Passo 1: Captura
                 </button>
                 <button 
                  onClick={() => setActiveTab('details')}
                  className={`text-sm font-bold pb-2 border-b-2 transition-all ${activeTab === 'details' ? 'border-sky-500 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                 >
                   Passo 2: Diagnóstico
                 </button>
              </nav>
              <button 
                onClick={onCancel}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-all"
              >
                <X size={20} />
              </button>
           </div>

           <form onSubmit={handleSubmit} className="flex-1 p-8 overflow-y-auto space-y-8">
              <AnimatePresence mode="wait">
                {activeTab === 'images' ? (
                  <motion.div 
                    key="step1"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="space-y-6"
                  >
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase ml-1">Identificação do Equipamento / Componente</label>
                      <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-500 transition-colors">
                          <MapPin size={18} />
                        </div>
                        <input 
                          type="text" 
                          value={formData.location}
                          onChange={(e) => setFormData({...formData, location: e.target.value})}
                          placeholder="Ex: Quadro Q01 - Disjuntor Geral"
                          className="w-full pl-12 pr-4 py-4 bg-slate-100 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold"
                        />
                      </div>
                    </div>

                    <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100 italic text-slate-500 text-sm leading-relaxed">
                      "Utilize a imagem térmica para identificar o ponto exato da anomalia. Nossa IA cuidará de sugerir os riscos após o upload."
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Título do Laudo</label>
                        <input 
                          required
                          type="text" 
                          value={formData.title}
                          onChange={(e) => setFormData({...formData, title: e.target.value})}
                          placeholder="Ex: Aquecimento excessivo na conexão superior."
                          className="w-full px-5 py-4 bg-slate-100 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold"
                        />
                      </div>

                      {/* NBR Technical Data Grid */}
                      <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100 space-y-4">
                        <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                           <Thermometer size={14} className="text-sky-500" />
                           Análise Quantitativa (NBR 16818 / 15572)
                        </h4>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Temp. Máxima (°C)</label>
                            <input 
                              type="number" 
                              step="0.1"
                              value={formData.temperatureMax}
                              onChange={(e) => updateTechnicalField('temperatureMax', parseFloat(e.target.value))}
                              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none transition-all font-bold text-slate-900"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Temp. Ref. (°C)</label>
                            <input 
                              type="number" 
                              step="0.1"
                              value={formData.temperatureRef}
                              onChange={(e) => updateTechnicalField('temperatureRef', parseFloat(e.target.value))}
                              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none transition-all font-bold text-slate-900"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">ΔT (°C)</label>
                            <div className="w-full px-4 py-3 bg-slate-200/50 border border-slate-200 rounded-xl font-extrabold text-sky-600 flex items-center justify-center">
                              {formData.deltaT}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Carga (%)</label>
                            <input 
                              type="number" 
                              value={formData.loadPercent}
                              onChange={(e) => updateTechnicalField('loadPercent', parseInt(e.target.value))}
                              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:border-sky-500 outline-none transition-all font-bold text-slate-900"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-slate-200/50">
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase ml-1">Emissividade (ε)</label>
                            <input 
                              type="number" 
                              step="0.01"
                              max="1"
                              value={formData.emissivity}
                              onChange={(e) => updateTechnicalField('emissivity', parseFloat(e.target.value))}
                              className="w-full px-3 py-2 bg-white/50 border border-slate-100 rounded-lg text-xs font-bold text-slate-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase ml-1">Tamb (°C)</label>
                            <input 
                              type="number" 
                              step="0.1"
                              value={formData.ambientTemp}
                              onChange={(e) => updateTechnicalField('ambientTemp', parseFloat(e.target.value))}
                              className="w-full px-3 py-2 bg-white/50 border border-slate-100 rounded-lg text-xs font-bold text-slate-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase ml-1">Umidade (%)</label>
                            <input 
                              type="number" 
                              value={formData.humidity}
                              onChange={(e) => updateTechnicalField('humidity', parseInt(e.target.value))}
                              className="w-full px-3 py-2 bg-white/50 border border-slate-100 rounded-lg text-xs font-bold text-slate-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase ml-1">Distância (m)</label>
                            <input 
                              type="number" 
                              step="0.1"
                              value={formData.distance}
                              onChange={(e) => updateTechnicalField('distance', parseFloat(e.target.value))}
                              className="w-full px-3 py-2 bg-white/50 border border-slate-100 rounded-lg text-xs font-bold text-slate-600"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Severidade (Critério Técnico)</label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                           {Object.values(Severity).map((level) => (
                             <button
                                key={level}
                                type="button"
                                onClick={() => setFormData({...formData, severity: level})}
                                className={`px-3 py-3 rounded-2xl text-xs font-bold border-2 transition-all active:scale-95 ${formData.severity === level ? severityStyles[level] + ' border-current' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-300'}`}
                             >
                               {level}
                             </button>
                           ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                         <label className="text-xs font-bold text-slate-400 uppercase ml-1">Descrição Detalhada</label>
                         <textarea 
                          rows={3}
                          value={formData.description}
                          onChange={(e) => setFormData({...formData, description: e.target.value})}
                          className="w-full px-5 py-4 bg-slate-100 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-medium resize-none text-sm"
                          placeholder="Análise técnica do que foi observado..."
                         />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Causa Provável</label>
                            <input 
                              type="text" 
                              value={formData.possibleCause}
                              onChange={(e) => setFormData({...formData, possibleCause: e.target.value})}
                              className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all text-sm font-medium"
                              placeholder="Ex: Conexão frouxa"
                            />
                         </div>
                         <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Recomendação</label>
                            <input 
                              type="text" 
                              value={formData.recommendation}
                              onChange={(e) => setFormData({...formData, recommendation: e.target.value})}
                              className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all text-sm font-medium"
                              placeholder="Ex: Reaperto conforme torque"
                            />
                         </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
           </form>

           <div className="p-8 border-t border-slate-100 bg-slate-50 flex justify-between gap-4">
              <button 
                type="button" 
                onClick={onCancel}
                className="px-6 py-4 text-slate-400 font-bold hover:text-slate-600 transition-colors"
              >
                Cancelar
              </button>
              
              <div className="flex gap-3">
                {activeTab === 'details' && (
                   <button 
                    type="button"
                    onClick={() => setActiveTab('images')}
                    className="px-6 py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-100 transition-all active:scale-95"
                   >
                     Voltar Passo
                   </button>
                )}
                
                {activeTab === 'images' ? (
                   <button 
                    type="button"
                    onClick={() => setActiveTab('details')}
                    disabled={!thermalImg}
                    className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50 disabled:grayscale"
                   >
                     Continuar Diagnóstico
                   </button>
                ) : (
                  <button 
                    onClick={handleSubmit}
                    className="px-10 py-4 bg-sky-500 text-white rounded-2xl font-bold shadow-xl shadow-sky-500/20 hover:bg-sky-600 hover:-translate-y-0.5 transition-all active:scale-95 flex items-center gap-2"
                  >
                    <Save size={20} />
                    <span>Salvar Item</span>
                  </button>
                )}
              </div>
           </div>
        </div>
      </motion.div>
    </div>
  );
};
