import React, { useRef, useState, useEffect } from 'react';
import { Eraser, PenTool, CheckCircle } from 'lucide-react';

interface Props {
  onChange: (base64: string | null) => void;
  initialImage?: string | null;
}

export const SignatureCanvas: React.FC<Props> = ({ onChange, initialImage }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  // Initialize canvas size and context
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      // Set canvas resolution to match its display size
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
          canvas.width = rect.width;
          canvas.height = 200; // Fixed height
      }
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#0f172a'; // Slate 900
        ctx.lineWidth = 3; // Thicker line
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }

      // If there is an initial image provided (e.g. from saved technician), draw it?
      // Actually, if initialImage is provided, we usually show an <img> tag outside, 
      // but if we want to edit, we start clean. 
      // This component is mostly for NEW signatures.
      if (initialImage) {
          setHasSignature(true);
      }
    }
  }, [initialImage]);

  const getCoordinates = (event: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in event) {
       clientX = event.touches[0].clientX;
       clientY = event.touches[0].clientY;
    } else {
       clientX = (event as React.MouseEvent).clientX;
       clientY = (event as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    // Prevent scrolling on mobile
    if (e.type === 'touchstart') {
       // e.preventDefault(); // handled by style touch-action: none
    }
    
    setIsDrawing(true);
    setHasSignature(true);
    const coords = getCoordinates(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
        ctx.beginPath();
        ctx.moveTo(coords.x, coords.y);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    
    // Prevent scrolling on mobile
    if (e.type === 'touchmove') {
       // e.preventDefault(); 
    }
    
    const coords = getCoordinates(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
    }
  };

  const stopDrawing = () => {
    if (isDrawing) {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        if (canvas) {
            onChange(canvas.toDataURL());
        }
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasSignature(false);
      onChange(null);
    }
  };

  return (
    <div className="border-2 border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm w-full">
      <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
        <div className="flex items-center gap-2 text-slate-700 text-sm font-bold">
            <PenTool size={16} />
            <span>Assinatura Digital</span>
        </div>
        <button 
            type="button" 
            onClick={clearCanvas} 
            className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-1 font-semibold uppercase tracking-wider transition-colors"
        >
            <Eraser size={14} /> Limpar
        </button>
      </div>
      
      <div className="bg-white w-full relative group">
          <canvas
            ref={canvasRef}
            height={200}
            className="w-full cursor-crosshair active:cursor-crosshair block"
            style={{ touchAction: 'none' }} 
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
          {/* Guide Line */}
          <div className="absolute bottom-10 left-10 right-10 border-b border-slate-300 pointer-events-none opacity-50"></div>
          
          {!hasSignature && !initialImage && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="text-slate-300 text-2xl font-bold opacity-20 uppercase select-none">Assine Aqui</span>
              </div>
          )}
      </div>
      
      <div className={`px-4 py-2 border-t text-center transition-colors ${hasSignature ? 'bg-green-50 border-green-100' : 'bg-slate-50 border-slate-100'}`}>
        {hasSignature ? (
             <p className="text-[10px] text-green-600 font-bold flex items-center justify-center gap-1">
                 <CheckCircle size={12} /> Assinatura Capturada
             </p>
        ) : (
             <p className="text-[10px] text-slate-400 font-medium">Use o mouse ou o dedo para assinar na área branca</p>
        )}
      </div>
    </div>
  );
};