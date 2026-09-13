import React, { useRef, useState, useEffect, useCallback } from 'react';
import { 
  Pencil, Eraser, Trash2, Download, X, Undo2, 
  Palette, Minus, Circle 
} from 'lucide-react';
import { Button } from '../ui/Button';

interface WhiteboardProps {
  onClose: () => void;
  onDrawSignal?: (drawData: any) => void;
  remoteDrawData?: any;
}

const COLORS = [
  { name: 'Đen', value: '#1e293b' },
  { name: 'Đỏ', value: '#ef4444' },
  { name: 'Xanh dương', value: '#3b82f6' },
  { name: 'Xanh lá', value: '#22c55e' },
  { name: 'Vàng', value: '#eab308' },
  { name: 'Tím', value: '#a855f7' },
];

const STROKE_WIDTHS = [2, 4, 8, 14];

export const Whiteboard: React.FC<WhiteboardProps> = ({ onClose, onDrawSignal, remoteDrawData }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState('#1e293b');
  const [lineWidth, setLineWidth] = useState(4);

  // Resize canvas to match display size
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, []);

  // Draw remote stroke
  useEffect(() => {
    if (!remoteDrawData || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (remoteDrawData.type === 'CLEAR') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }

    if (remoteDrawData.type === 'STROKE') {
      const { x0, y0, x1, y1, strokeColor, strokeWidth } = remoteDrawData;
      ctx.beginPath();
      ctx.moveTo(x0 * canvas.width, y0 * canvas.height);
      ctx.lineTo(x1 * canvas.width, y1 * canvas.height);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }, [remoteDrawData]);

  const drawLine = (x0: number, y0: number, x1: number, y1: number, strokeColor: string, strokeWidth: number, emit = true) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    if (emit && onDrawSignal) {
      onDrawSignal({
        type: 'STROKE',
        x0: x0 / canvas.width,
        y0: y0 / canvas.height,
        x1: x1 / canvas.width,
        y1: y1 / canvas.height,
        strokeColor,
        strokeWidth
      });
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    isDrawingRef.current = true;
    lastPointRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const currentPoint = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };

    const strokeColor = tool === 'eraser' ? '#ffffff' : color;
    const strokeWidth = tool === 'eraser' ? lineWidth * 3 : lineWidth;

    drawLine(lastPointRef.current.x, lastPointRef.current.y, currentPoint.x, currentPoint.y, strokeColor, strokeWidth);
    lastPointRef.current = currentPoint;
  };

  const handleMouseUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (onDrawSignal) {
      onDrawSignal({ type: 'CLEAR' });
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `whiteboard-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="relative flex-1 h-full flex flex-col bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
      {/* Top Toolbar */}
      <div className="h-14 bg-slate-800/90 backdrop-blur-md border-b border-slate-700 px-4 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-2">
          {/* Pen / Eraser */}
          <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
            <button
              onClick={() => setTool('pen')}
              className={`p-2 rounded-md transition-colors ${tool === 'pen' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Bút vẽ"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTool('eraser')}
              className={`p-2 rounded-md transition-colors ${tool === 'eraser' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Cục tẩy"
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          <div className="h-6 w-px bg-slate-700 mx-1"></div>

          {/* Colors */}
          {tool === 'pen' && (
            <div className="flex items-center gap-1 bg-slate-900 rounded-lg p-1 border border-slate-700">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  className={`w-6 h-6 rounded-full transition-transform ${color === c.value ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
          )}

          {/* Stroke Widths */}
          <div className="flex items-center gap-1 bg-slate-900 rounded-lg p-1 border border-slate-700">
            {STROKE_WIDTHS.map((w) => (
              <button
                key={w}
                onClick={() => setLineWidth(w)}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${lineWidth === w ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
                title={`Độ dày: ${w}px`}
              >
                <div 
                  className="rounded-full bg-current" 
                  style={{ width: `${Math.min(w * 1.5, 12)}px`, height: `${Math.min(w * 1.5, 12)}px` }} 
                />
              </button>
            ))}
          </div>

          <div className="h-6 w-px bg-slate-700 mx-1"></div>

          {/* Clear & Download */}
          <button
            onClick={handleClear}
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-700/50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium"
            title="Xóa toàn bộ bảng"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Xóa bảng</span>
          </button>

          <button
            onClick={handleDownload}
            className="p-2 text-slate-400 hover:text-sky-400 hover:bg-slate-700/50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium"
            title="Lưu ảnh bảng trắng"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Tải ảnh</span>
          </button>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
          title="Đóng bảng trắng"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 relative w-full h-full bg-white cursor-crosshair">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="absolute inset-0 w-full h-full"
        />
      </div>
    </div>
  );
};
