
import React, { useState } from 'react';
import { Report, Severity, CompanySettings } from '../types';
import { Printer, ArrowLeft, Download, MapPin, Phone, Loader2, Globe, Mail } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, Label } from 'recharts';

interface Props {
  report: Report;
  companySettings: CompanySettings | null;
  onBack: () => void;
}

export const ReportView: React.FC<Props> = ({ report, companySettings, onBack }) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  
  const severityCounts = report.items.reduce((acc, item) => {
    acc[item.severity] = (acc[item.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.values(Severity).map(sev => ({
    name: sev,
    value: severityCounts[sev] || 0
  })).filter(item => item.value > 0);

  const severityColors = {
    [Severity.LOW]: '#10b981', // green
    [Severity.MEDIUM]: '#f59e0b', // amber
    [Severity.HIGH]: '#f97316', // orange
    [Severity.CRITICAL]: '#ef4444', // red
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    setIsGeneratingPdf(true);
    const element = document.getElementById('report-content');
    
    // Save original styles to revert later
    // We enforce 210mm width explicitly on the element during PDF generation
    // so that it looks exactly like A4 regardless of screen size.
    const originalWidth = element?.style.width;
    const originalMaxWidth = element?.style.maxWidth;
    
    if (element) {
        element.style.width = '210mm';
        element.style.maxWidth = '210mm';
        element.style.margin = '0 auto';
    }

    const opt = {
        margin: [5, 5, 5, 5], 
        filename: `Relatorio_${report.client.name.replace(/[^a-zA-Z0-9]/g, '_')}_${report.date.split('T')[0]}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
            scale: 2, 
            useCORS: true, 
            logging: false,
            // A4 width in pixels at 96dpi is approx 794px.
            // Setting this ensures the canvas renders at the correct logical size.
            windowWidth: 794 
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { 
            mode: ['avoid-all', 'css', 'legacy'],
            before: '.page-break',
            // Added 'footer' to avoid list to try keep it with content
            avoid: ['.break-inside-avoid', '.recharts-wrapper', 'img', '.item-card', 'footer']
        }
    };

    try {
        // @ts-ignore
        await window.html2pdf().set(opt).from(element).save();
    } catch (e) {
        console.error("PDF Generation Error", e);
        alert("Erro ao gerar PDF. Tente usar a opção Imprimir > Salvar como PDF.");
    } finally {
        if (element) {
            element.style.width = originalWidth || '';
            element.style.maxWidth = originalMaxWidth || '';
        }
        setIsGeneratingPdf(false);
    }
  };

  // Custom Tooltip for the Chart
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2 border border-slate-100 shadow-xl rounded text-xs">
          <p className="font-bold text-slate-700 mb-0.5">{payload[0].name}</p>
          <p className="text-slate-500">
            <span className="font-bold text-slate-900">{payload[0].value}</span> pontos
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-200 pb-10 print:bg-white print:pb-0 print:h-auto">
      <style>{`
        @media print {
            .no-print { display: none !important; }
            body { -webkit-print-color-adjust: exact; }
            @page { size: A4; margin: 0; }
        }
        .pdf-export-mode .no-print { display: none !important; }
      `}</style>

      {/* Floating Actions (Hidden on Print) */}
      <div className="fixed top-0 left-0 right-0 bg-slate-900 text-white p-4 flex justify-between items-center z-50 no-print shadow-md">
        <button onClick={onBack} className="flex items-center text-slate-300 hover:text-white transition-colors">
          <ArrowLeft className="mr-2" size={20} /> <span className="hidden md:inline">Voltar e Editar</span>
        </button>
        <h1 className="font-bold text-lg hidden md:block">Visualizar Relatório</h1>
        <div className="flex gap-3">
             <button 
                onClick={handlePrint} 
                className="bg-slate-700 px-4 py-2 rounded text-white font-medium hover:bg-slate-600 flex items-center transition-colors"
            >
                <Printer className="mr-2" size={18} /> Imprimir
            </button>
            <button 
                onClick={handleDownloadPDF} 
                disabled={isGeneratingPdf}
                className="bg-accent px-4 py-2 rounded text-white font-bold hover:bg-sky-600 flex items-center shadow-lg transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isGeneratingPdf ? <Loader2 className="animate-spin mr-2" size={18} /> : <Download className="mr-2" size={18} />}
                Baixar PDF
            </button>
        </div>
      </div>

      {/* Printable Content - A4 Specification */}
      {/* 
         We set max-w-[210mm] here for visual preview on desktop.
         When generating PDF via JS, we force width=210mm in handleDownloadPDF
      */}
      <div id="report-content" className="mx-auto bg-white shadow-2xl mt-24 min-h-[297mm] p-[10mm] md:p-[15mm] print:m-0 print:shadow-none print:mt-0 print:w-full print:max-w-none box-border max-w-[210mm]">
        
        {/* Header - Dynamic Company Info */}
        <header className="border-b-4 border-slate-900 pb-6 mb-8 flex flex-col md:flex-row justify-between items-start gap-8 break-inside-avoid">
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-4 mb-2">
                 {companySettings?.logo ? (
                     <img src={companySettings.logo} alt="Logo" className="h-16 w-auto object-contain flex-shrink-0" />
                 ) : (
                     <img src="https://orderservice.srv.br/logo.png" alt="Logo" className="h-16 w-auto object-contain flex-shrink-0" />
                 )}
                 <div className="min-w-0">
                    <h1 className="text-xl font-bold text-slate-800 uppercase tracking-tight break-words leading-tight">
                        {companySettings?.name || "ARL ELETRICA Solução"}
                    </h1>
                    {companySettings && (
                        <div className="text-[10px] text-slate-500 mt-1 space-y-0.5">
                            {companySettings.address && <p className="break-words">{companySettings.address}</p>}
                            <div className="flex flex-wrap gap-x-3 gap-y-1">
                                {companySettings.phone && <span className="flex items-center"><Phone size={8} className="mr-1 flex-shrink-0"/>{companySettings.phone}</span>}
                                {companySettings.email && <span className="flex items-center"><Mail size={8} className="mr-1 flex-shrink-0"/>{companySettings.email}</span>}
                                {companySettings.website && <span className="flex items-center"><Globe size={8} className="mr-1 flex-shrink-0"/>{companySettings.website}</span>}
                            </div>
                        </div>
                    )}
                 </div>
            </div>
          </div>
          <div className="text-right flex-shrink-0 mt-4 md:mt-0">
             <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight uppercase mb-1">Relatório Termográfico</h2>
            <div className="bg-slate-100 p-2 rounded border border-slate-200 inline-block text-right min-w-[120px]">
                <p className="text-[10px] text-slate-500 font-bold uppercase">ID do Relatório</p>
                <p className="text-sm font-mono text-slate-900 font-bold">{report.id}</p>
            </div>
            <p className="text-sm text-slate-500 mt-2 font-medium">Data: {new Date(report.date).toLocaleDateString('pt-BR')}</p>
          </div>
        </header>

        {/* Client Info */}
        <section className="bg-slate-50 p-6 rounded-lg mb-8 border border-slate-100 print:border border-slate-200 print:bg-transparent break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-widest border-b border-slate-200 pb-1">Dados do Cliente</h2>
          <div className="grid grid-cols-2 gap-y-4 gap-x-8">
            <div className="col-span-2 md:col-span-1">
                <p className="text-xs text-slate-500 uppercase">Cliente</p>
                <p className="font-bold text-lg text-slate-800 break-words">{report.client.name}</p>
            </div>
            <div>
                <p className="text-xs text-slate-500 uppercase">Contato</p>
                <p className="font-semibold text-slate-800">{report.client.contactPerson}</p>
            </div>
             <div>
                <p className="text-xs text-slate-500 uppercase">Email</p>
                <p className="font-medium text-slate-700 break-all">{report.client.email}</p>
            </div>
             <div>
                <p className="text-xs text-slate-500 uppercase">Telefone</p>
                <div className="flex items-center text-slate-700">
                    <Phone size={14} className="mr-1 text-slate-400"/>
                    <p className="font-medium">{report.client.phone}</p>
                </div>
            </div>
            <div className="col-span-2">
                <p className="text-xs text-slate-500 uppercase">Endereço</p>
                <div className="flex items-center text-slate-700">
                    <MapPin size={16} className="mr-1 text-slate-400 flex-shrink-0"/>
                    <p>{report.client.address}</p>
                </div>
            </div>
          </div>
        </section>

        {/* Executive Summary & Charts */}
        <section className="mb-10 page-break break-inside-avoid">
           <h2 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-widest border-b border-slate-200 pb-1">Resumo Executivo</h2>
           
           <div className="flex flex-col md:flex-row gap-8 items-stretch">
              <div className="flex-1 text-justify text-slate-700 leading-relaxed text-sm bg-white p-4 rounded border border-slate-100 print:border-slate-200">
                  <p className="font-bold text-slate-900 mb-2">Considerações Gerais:</p>
                  {report.summary || "Nenhum resumo fornecido pelo técnico."}
              </div>
              
              <div className="w-full md:w-[35%] min-h-[220px] bg-white rounded border border-slate-100 print:border-slate-200 p-2 flex flex-col items-center justify-center break-inside-avoid relative">
                  <h3 className="text-xs font-bold text-slate-500 uppercase mb-2 absolute top-3 left-3">Estatísticas</h3>
                  <div className="w-full h-[200px] mt-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={75}
                                paddingAngle={5}
                                dataKey="value"
                                cornerRadius={4}
                                stroke="none"
                            >
                                {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={severityColors[entry.name as Severity]} />
                                ))}
                                <Label 
                                    content={({ viewBox }) => {
                                        // @ts-ignore
                                        const { cx, cy } = viewBox;
                                        return (
                                            <text x={cx} y={cy} fill="#334155" textAnchor="middle" dominantBaseline="central">
                                                <tspan x={cx} y={cy - 5} fontSize="24" fontWeight="bold">{report.items.length}</tspan>
                                                <tspan x={cx} y={cy + 15} fontSize="10" fill="#94a3b8" fontWeight="bold" letterSpacing="0.05em">TOTAL</tspan>
                                            </text>
                                        );
                                    }}
                                />
                            </Pie>
                            {!isGeneratingPdf && <Tooltip content={<CustomTooltip />} cursor={false} />}
                            <Legend 
                                verticalAlign="bottom" 
                                align="center"
                                iconType="circle"
                                iconSize={8}
                                height={24}
                                formatter={(value) => <span className="text-slate-600 font-bold text-[10px] ml-1 uppercase">{value}</span>}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                  </div>
              </div>
           </div>
        </section>

        {/* Inspection Items */}
        <section>
            <h2 className="text-sm font-bold text-slate-400 mb-6 uppercase tracking-widest border-b border-slate-200 pb-1">Detalhamento das Anomalias</h2>
            
            <div className="space-y-8">
                {report.items.map((item, index) => (
                    <div key={item.id} className="item-card border border-slate-200 rounded-xl overflow-hidden break-inside-avoid page-break shadow-sm print:shadow-none print:border-slate-300">
                        
                        {/* Item Header */}
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-start print:bg-slate-100">
                            <div className="flex-1">
                                <div className="flex items-center gap-3">
                                    <span className="flex items-center justify-center bg-slate-200 text-slate-600 font-bold rounded-full w-8 h-8 text-sm print:border print:border-slate-300 flex-shrink-0">
                                        {index + 1}
                                    </span>
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-lg leading-tight">{item.title}</h3>
                                        {item.location && (
                                            <div className="flex items-center mt-1 text-slate-500">
                                                <MapPin size={12} className="mr-1 flex-shrink-0" />
                                                <span className="text-xs font-bold uppercase tracking-wide">{item.location}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col items-end flex-shrink-0 ml-2">
                                <span className="text-[10px] text-slate-400 uppercase font-bold mb-1">Severidade</span>
                                <span 
                                    className="px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider border print:border-current"
                                    style={{ 
                                        backgroundColor: `${severityColors[item.severity]}15`, 
                                        color: severityColors[item.severity],
                                        borderColor: `${severityColors[item.severity]}40`
                                    }}
                                >
                                    {item.severity}
                                </span>
                            </div>
                        </div>
                        
                        {/* Item Content */}
                        <div className="p-6 bg-white">
                            {/* Images Grid */}
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="space-y-2">
                                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-black h-56 flex items-center justify-center group print:border-slate-300">
                                         {item.thermalImage ? (
                                            <img src={item.thermalImage} alt="Thermal" className="max-h-full max-w-full object-contain" />
                                        ) : (
                                            <span className="text-slate-500 text-xs">Sem Imagem</span>
                                        )}
                                        <div className="absolute top-2 left-2 bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded backdrop-blur-sm print:bg-transparent print:text-black print:border print:border-black">
                                            TERMOGRAMA
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 h-56 flex items-center justify-center print:border-slate-300 print:bg-white">
                                        {item.visualImage ? (
                                            <img src={item.visualImage} alt="Visual" className="max-h-full max-w-full object-contain" />
                                        ) : (
                                            <div className="flex flex-col items-center text-slate-300">
                                                <span className="text-xs font-medium">Foto Digital</span>
                                                <span className="text-[10px]">Não disponível</span>
                                            </div>
                                        )}
                                         <div className="absolute top-2 left-2 bg-white/80 text-slate-800 border border-slate-200 text-[10px] font-bold px-2 py-1 rounded backdrop-blur-sm">
                                            FOTO DIGITAL
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Analysis Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                                <div>
                                    <div className="mb-4">
                                        <h4 className="text-xs font-bold text-slate-400 uppercase mb-1">Descrição do Problema</h4>
                                        <p className="text-sm text-slate-700 text-justify leading-relaxed">{item.description}</p>
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-400 uppercase mb-1">Causa Provável</h4>
                                        <p className="text-sm text-slate-700 text-justify leading-relaxed">{item.possibleCause}</p>
                                    </div>
                                </div>
                                <div className="bg-blue-50/50 p-4 rounded-lg border border-blue-100 h-fit print:border-slate-200 print:bg-transparent">
                                    <h4 className="text-xs font-bold text-accent uppercase mb-2 flex items-center print:text-slate-800">
                                        Recomendação Técnica
                                    </h4>
                                    <p className="text-sm text-slate-800 text-justify leading-relaxed font-medium">
                                        {item.recommendation}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>

        {/* Footer Signature */}
        <footer className="mt-6 pt-4 border-t border-slate-200 break-inside-avoid">
            <div className="flex flex-row justify-between items-end">
                <div className="text-slate-400 text-[10px]">
                    <p className="font-bold text-slate-500">{companySettings?.name || "ARL ELETRICA Solução"}</p>
                    <p>Relatório gerado em {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
                    <p>ID: {report.id}</p>
                    {companySettings?.website && <p>{companySettings.website}</p>}
                </div>

                <div className="text-center w-64">
                    <div className="h-24 flex items-end justify-center mb-2">
                         {report.technicianSignature ? (
                            <img src={report.technicianSignature} alt="Assinatura" className="max-h-20 object-contain" />
                        ) : (
                            <span className="text-slate-200 text-xs italic mb-4">Assinado Digitalmente</span>
                        )}
                    </div>
                    <div className="border-t border-slate-800 pt-2">
                        <p className="font-bold text-slate-900 text-sm">{report.technician}</p>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">Técnico Responsável</p>
                    </div>
                </div>
            </div>
        </footer>
      </div>
    </div>
  );
};
