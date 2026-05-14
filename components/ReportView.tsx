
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
    
    if (!element) {
        setIsGeneratingPdf(false);
        return;
    }

    // Add classes to bypass any shell/layout restrictions
    document.body.classList.add('pdf-export-mode');
    
    const opt = {
        margin: [0, 0, 0, 0], 
        filename: `Relatorio_${report.client.name.replace(/[^a-zA-Z0-9]/g, '_')}_${report.date.split('T')[0]}.pdf`,
        image: { type: 'jpeg', quality: 1.0 },
        html2canvas: { 
            scale: 3, // High quality
            useCORS: true, 
            logging: false,
            letterRendering: true,
            scrollX: 0,
            scrollY: 0,
            windowWidth: 1200
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { 
            mode: ['avoid-all', 'css', 'legacy'],
            before: '.page-break',
            avoid: ['.break-inside-avoid', '.recharts-wrapper', 'img', '.item-card', 'footer', 'header']
        }
    };

    try {
        // @ts-ignore
        const worker = window.html2pdf().set(opt).from(element);
        await worker.save();
    } catch (e) {
        console.error("PDF Generation Error", e);
        alert("Erro ao gerar PDF. Sugestão: Use a opção 'Imprimir' e escolha 'Salvar como PDF'.");
    } finally {
        document.body.classList.remove('pdf-export-mode');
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
    <div className="min-h-screen bg-slate-200 pb-10 print:bg-white print:p-0 print:m-0 print:block">
      <style>{`
        /* Aggressive Print Override */
        @media print {
            /* Hide all UI elements except the report content */
            .no-print, header:not(#report-content header), aside, nav {
                display: none !important;
            }

            /* Reset layout height and overflow for ALL ancestors */
            html, body, #root, div[class*="h-screen"], main, div[class*="flex-1"], div[class*="overflow-y-auto"] {
                height: auto !important;
                overflow: visible !important;
                display: block !important;
                position: static !important;
                padding: 0 !important;
                margin: 0 !important;
                background: white !important;
                box-shadow: none !important;
            }

            @page {
                size: A4;
                margin: 0;
            }

            #report-content {
                margin: 0 !important;
                padding: 10mm !important; /* Internal page margin */
                width: 210mm !important;
                max-width: 210mm !important;
                box-shadow: none !important;
                min-height: 297mm !important;
                background: white !important;
                border: none !important;
                transform: none !important;
            }
            
            /* Background colors and images fixing */
            * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
        }
        
        .pdf-export-mode #report-content {
            width: 210mm !important;
            max-width: 210mm !important;
            padding: 15mm !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            background: white !important;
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
      <div id="report-content" className="mx-auto bg-white shadow-2xl mt-24 min-h-[297mm] p-[12mm] print:m-0 print:shadow-none print:mt-0 print:w-full print:max-w-none box-border max-w-[210mm]">
        
        {/* Header - Dynamic Company Info */}
        <header className="border-b-4 border-slate-900 pb-3 mb-4 flex justify-between items-start gap-4 break-inside-avoid">
          <div className="flex-1">
            <div className="flex items-start gap-4">
                 {companySettings?.logo ? (
                     <img src={companySettings.logo} alt="Logo" className="h-14 w-auto object-contain flex-shrink-0" />
                 ) : (
                     <img src="https://orderservice.srv.br/logo.png" alt="Logo" className="h-14 w-auto object-contain flex-shrink-0" />
                 )}
                 <div className="flex-1">
                    <h1 className="text-xl font-bold text-slate-800 uppercase tracking-tight leading-tight">
                        {companySettings?.name || "ARL ELETRICA Solução"}
                    </h1>
                    {companySettings && (
                        <div className="text-[10px] text-slate-500 mt-1 space-y-0.5 max-w-[300px]">
                            {companySettings.address && <p className="leading-tight">{companySettings.address}</p>}
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                                {companySettings.phone && <span className="flex items-center"><Phone size={8} className="mr-1 flex-shrink-0"/>{companySettings.phone}</span>}
                                {companySettings.email && <span className="flex items-center"><Mail size={8} className="mr-1 flex-shrink-0"/>{companySettings.email}</span>}
                                {companySettings.website && <span className="flex items-center"><Globe size={8} className="mr-1 flex-shrink-0"/>{companySettings.website}</span>}
                            </div>
                        </div>
                    )}
                 </div>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
             <h2 className="text-lg font-extrabold text-slate-900 tracking-tighter uppercase mb-0.5 whitespace-nowrap">Relatório Termográfico</h2>
            <div className="bg-slate-50 px-2 py-1 rounded border border-slate-200 inline-block text-right">
                <p className="text-[9px] text-slate-500 font-bold uppercase leading-tight">Nº Relatório</p>
                <p className="text-xs font-bold text-slate-900">{report.id}</p>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 font-medium">Data: {new Date(report.date).toLocaleDateString('pt-BR')}</p>
          </div>
        </header>

        {/* Client Info */}
        <section className="bg-slate-50 p-4 rounded-lg mb-3 border border-slate-100 print:border border-slate-200 print:bg-transparent break-inside-avoid">
          <h2 className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest border-b border-slate-200 pb-1">Dados do Cliente</h2>
          <div className="grid grid-cols-2 gap-y-2 gap-x-6">
            <div className="col-span-1">
                <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Cliente</p>
                <p className="font-bold text-sm text-slate-800 leading-tight">{report.client.name}</p>
            </div>
            <div className="col-span-1">
                <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Contato</p>
                <p className="font-semibold text-xs text-slate-800">{report.client.contactPerson}</p>
            </div>
            <div className="col-span-1">
                <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Email</p>
                <p className="font-medium text-slate-700 break-all text-[11px]">{report.client.email}</p>
            </div>
             <div className="col-span-1">
                <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Telefone</p>
                <div className="flex items-center text-slate-700">
                    <Phone size={10} className="mr-1 text-slate-400"/>
                    <p className="font-medium text-xs">{report.client.phone}</p>
                </div>
            </div>
            <div className="col-span-2">
                <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Endereço</p>
                <div className="flex items-center text-slate-700 mt-0.5">
                    <MapPin size={12} className="mr-1 text-slate-400 flex-shrink-0"/>
                    <p className="text-xs">{report.client.address}</p>
                </div>
            </div>
          </div>
        </section>

        {/* Executive Summary & Charts */}
        <section className="mb-4 break-inside-avoid">
           <h2 className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest border-b border-slate-200 pb-0.5">Resumo Executivo</h2>
           
           <div className="flex flex-col md:flex-row gap-4 items-stretch">
              <div className="flex-1 text-justify text-slate-700 leading-relaxed text-xs bg-white p-3 rounded border border-slate-100 print:border-slate-200">
                  <p className="font-bold text-slate-900 mb-1">Considerações Gerais:</p>
                  {report.summary || "Nenhum resumo fornecido pelo técnico."}
              </div>
              
              <div className="w-full md:w-[28%] min-h-[140px] bg-white rounded border border-slate-100 print:border-slate-200 p-2 flex flex-col items-center justify-center break-inside-avoid relative">
                  <h3 className="text-[9px] font-bold text-slate-500 uppercase mb-1 absolute top-2 left-2">Estatísticas</h3>
                  <div className="w-full h-[120px] mt-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={55}
                                paddingAngle={5}
                                dataKey="value"
                                cornerRadius={2}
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
                                                <tspan x={cx} y={cy - 4} fontSize="18" fontWeight="bold">{report.items.length}</tspan>
                                                <tspan x={cx} y={cy + 10} fontSize="8" fill="#94a3b8" fontWeight="bold" letterSpacing="0.05em">TOTAL</tspan>
                                            </text>
                                        );
                                    }}
                                />
                            </Pie>
                            {!isGeneratingPdf && <Tooltip content={<CustomTooltip />} cursor={false} />}
                        </PieChart>
                    </ResponsiveContainer>
                  </div>
              </div>
           </div>
        </section>

        {/* Inspection Items */}
        <section className="mt-2">
            <h2 className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest border-b border-slate-200 pb-0.5">Detalhamento das Anomalias</h2>
            
            <div className="space-y-4">
                {report.items.map((item, index) => (
                    <div key={item.id} className="item-card border border-slate-200 rounded-xl overflow-hidden break-inside-avoid shadow-sm print:shadow-none print:border-slate-300">
                        
                        {/* Item Header */}
                        <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex justify-between items-start print:bg-slate-100">
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center justify-center bg-slate-200 text-slate-600 font-bold rounded-full w-6 h-6 text-xs print:border print:border-slate-300 flex-shrink-0">
                                        {index + 1}
                                    </span>
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-sm leading-tight">{item.title}</h3>
                                        {item.location && (
                                            <div className="flex items-center mt-0.5 text-slate-500">
                                                <MapPin size={10} className="mr-1 flex-shrink-0" />
                                                <span className="text-[9px] font-bold uppercase tracking-wide">{item.location}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col items-end flex-shrink-0 ml-2">
                                <span className="text-[8px] text-slate-400 uppercase font-bold mb-0.5">Severidade</span>
                                <span 
                                    className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border print:border-current"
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
                        <div className="p-3 bg-white">
                            {/* Images Grid */}
                            <div className="grid grid-cols-2 gap-3 mb-3">
                                <div className="space-y-1">
                                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-black h-44 flex items-center justify-center group print:border-slate-300">
                                         {item.thermalImage ? (
                                            <img src={item.thermalImage} alt="Thermal" className="max-h-full max-w-full object-contain" />
                                        ) : (
                                            <span className="text-slate-400 text-[10px]">Sem Imagem</span>
                                        )}
                                        <div className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[8px] font-bold px-1.5 py-0.5 rounded backdrop-blur-sm print:bg-transparent print:text-black print:border print:border-black">
                                            TERMOGRAMA
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 h-44 flex items-center justify-center print:border-slate-300 print:bg-white">
                                        {item.visualImage ? (
                                            <img src={item.visualImage} alt="Visual" className="max-h-full max-w-full object-contain" />
                                        ) : (
                                            <div className="flex flex-col items-center text-slate-300">
                                                <span className="text-[10px] font-medium">Foto Digital</span>
                                                <span className="text-[8px]">Não disponível</span>
                                            </div>
                                        )}
                                         <div className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[8px] font-bold px-1.5 py-0.5 rounded backdrop-blur-sm print:bg-transparent print:text-black print:border print:border-black">
                                            FOTO DIGITAL
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Analysis Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-100 print:bg-white print:border-slate-200">
                                        <div className="col-span-2 text-[8px] font-extrabold text-slate-400 uppercase tracking-widest mb-1 pb-1 border-b border-slate-200/50 flex justify-between items-center">
                                            <span>Dados Técnicos (NBR 16818)</span>
                                            <span className="text-sky-500">β=2k</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-slate-400 uppercase font-bold">Temp. Máx</span>
                                            <span className="text-sm font-bold text-slate-900">{item.temperatureMax.toFixed(1)}°C</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-slate-400 uppercase font-bold">Temp. Ref</span>
                                            <span className="text-sm font-bold text-slate-900">{item.temperatureRef.toFixed(1)}°C</span>
                                        </div>
                                        <div className="flex flex-col border-t border-slate-200/50 pt-1.5 mt-1.5">
                                            <span className="text-[8px] text-slate-400 uppercase font-bold">Diferencial (ΔT)</span>
                                            <span className="text-sm font-black text-sky-600">{item.deltaT.toFixed(1)}°C</span>
                                        </div>
                                        <div className="flex flex-col border-t border-slate-200/50 pt-1.5 mt-1.5">
                                            <span className="text-[8px] text-slate-400 uppercase font-bold">Carga (%)</span>
                                            <span className="text-sm font-bold text-slate-900">{item.loadPercent || 100}%</span>
                                        </div>
                                        <div className="col-span-2 grid grid-cols-4 gap-2 border-t border-slate-200/50 pt-2 mt-1">
                                            <div className="flex flex-col">
                                                <span className="text-[7px] text-slate-400 font-bold uppercase">ε: {item.emissivity}</span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[7px] text-slate-400 font-bold uppercase">Dist: {item.distance}m</span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[7px] text-slate-400 font-bold uppercase">Tamb: {item.ambientTemp}°C</span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[7px] text-slate-400 font-bold uppercase">Umid: {item.humidity}%</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-[9px] font-bold text-slate-400 uppercase mb-0.5">Descrição Técnica (NBR 15424)</h4>
                                        <p className="text-[11px] text-slate-700 text-justify leading-tight">{item.description}</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="bg-slate-50/80 p-3 rounded-lg border border-slate-100 print:border-slate-200 print:bg-white">
                                        <h4 className="text-[9px] font-bold text-slate-500 uppercase mb-1">Análise de Causa</h4>
                                        <p className="text-[11px] text-slate-700 text-justify leading-tight">{item.possibleCause}</p>
                                    </div>

                                    <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100 h-fit print:border-slate-200 print:bg-transparent">
                                        <h4 className="text-[9px] font-bold text-blue-600 uppercase mb-1 flex items-center print:text-slate-800">
                                            Recomendação Técnica e Ações Corretivas
                                        </h4>
                                        <p className="text-[11px] text-slate-800 text-justify leading-tight font-bold">
                                            {item.recommendation}
                                        </p>
                                    </div>
                                </div>
                             </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>

        {/* Normative References */}
        <section className="mt-6 pt-3 border-t border-slate-100 break-inside-avoid">
            <h4 className="text-[8px] font-extrabold text-slate-400 uppercase tracking-[0.2em] mb-2">Base Normativa / Technical Standards</h4>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1">
                <p className="text-[7px] text-slate-400 font-medium leading-none flex items-center gap-1">
                    <span className="w-1 h-1 bg-slate-300 rounded-full" />
                    ABNT NBR 16818:2020 – Procedimentos Gerais
                </p>
                <p className="text-[7px] text-slate-400 font-medium leading-none flex items-center gap-1">
                    <span className="w-1 h-1 bg-slate-300 rounded-full" />
                    ABNT NBR 16969:2021 – Princípios Gerais
                </p>
                <p className="text-[7px] text-slate-400 font-medium leading-none flex items-center gap-1">
                    <span className="w-1 h-1 bg-slate-300 rounded-full" />
                    ABNT NBR 15572:2013 – Guia de Inspeção
                </p>
                <p className="text-[7px] text-slate-400 font-medium leading-none flex items-center gap-1">
                    <span className="w-1 h-1 bg-slate-300 rounded-full" />
                    ABNT NBR 15763:2009 – Sistemas Elétricos
                </p>
                <p className="text-[7px] text-slate-400 font-medium leading-none flex items-center gap-1">
                    <span className="w-1 h-1 bg-slate-300 rounded-full" />
                    ABNT NBR 15424:2006 – Terminologia Técnica
                </p>
            </div>
        </section>

        {/* Footer Signature */}
        <footer className="mt-4 pt-4 border-t border-slate-200 break-inside-avoid">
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
                    <div className="border-t border-slate-800 pt-1.5">
                        <p className="font-bold text-slate-900 text-xs">{report.technician}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-wide">Técnico Responsável</p>
                    </div>
                </div>
            </div>
        </footer>
      </div>
    </div>
  );
};
