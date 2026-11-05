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
  const pendingPointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processedIdsRef = useRef<Set<string>>(new Set());

  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState('#1e293b');
  const [lineWidth, setLineWidth] = useState(4);

  // Resize canvas to match display size while preserving existing drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const initCanvas = () => {
      const w = parent.clientWidth || 800;
      const h = parent.clientHeight || 500;
      if (canvas.width !== w || canvas.height !== h) {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        const hasExisting = canvas.width > 0 && canvas.height > 0;
        if (hasExisting && tempCtx) {
          tempCtx.drawImage(canvas, 0, 0);
        }

        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (hasExisting && tempCanvas.width > 0) {
            ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
          }
        }
      }
    };

    initCanvas();
    const observer = new ResizeObserver(() => initCanvas());
    observer.observe(parent);
    return () => observer.disconnect();
  }, []);

  const renderRemoteEvent = useCallback((evt: any) => {
    const canvas = canvasRef.current;
    if (!canvas || !evt) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (evt.type === 'CLEAR') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }

    if (evt.type === 'PATH' && Array.isArray(evt.points) && evt.points.length >= 2) {
      const { points, strokeColor, strokeWidth } = evt;
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = strokeColor || '#1e293b';
      ctx.lineWidth = strokeWidth || 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.moveTo(points[0].x * canvas.width, points[0].y * canvas.height);
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const midX = ((prev.x + curr.x) / 2) * canvas.width;
        const midY = ((prev.y + curr.y) / 2) * canvas.height;
        ctx.quadraticCurveTo(prev.x * canvas.width, prev.y * canvas.height, midX, midY);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last.x * canvas.width, last.y * canvas.height);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (evt.type === 'STROKE') {
      const { x0, y0, x1, y1, strokeColor, strokeWidth } = evt;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0 * canvas.width, y0 * canvas.height);
      ctx.lineTo(x1 * canvas.width, y1 * canvas.height);
      ctx.strokeStyle = strokeColor || '#1e293b';
      ctx.lineWidth = strokeWidth || 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }, []);

  // Process all queued remote strokes without dropping intermediate segments
  useEffect(() => {
    if (!remoteDrawData || !canvasRef.current) return;
    const events = Array.isArray(remoteDrawData) ? remoteDrawData : [remoteDrawData];
    for (const evt of events) {
      if (!evt) continue;
      const id = evt._wid;
      if (id) {
        if (processedIdsRef.current.has(id)) continue;
        processedIdsRef.current.add(id);
        if (processedIdsRef.current.size > 1000) {
          const first = processedIdsRef.current.values().next().value;
          if (first) processedIdsRef.current.delete(first);
        }
      }
      renderRemoteEvent(evt);
    }
  }, [remoteDrawData, renderRemoteEvent]);

  const flushPendingPoints = useCallback((strokeColor: string, strokeWidth: number, keepLast = true) => {
    const canvas = canvasRef.current;
    if (!canvas || !onDrawSignal) return;
    const pts = pendingPointsRef.current;
    if (pts.length < 2) return;

    const normalized = pts.map(p => ({
      x: Number((p.x / canvas.width).toFixed(4)),
      y: Number((p.y / canvas.height).toFixed(4))
    }));

    onDrawSignal({
      type: 'PATH',
      points: normalized,
      strokeColor,
      strokeWidth
    });

    // Keep the last point as the start of the next batch so connected paths never have gaps
    pendingPointsRef.current = keepLast ? [pts[pts.length - 1]] : [];
  }, [onDrawSignal]);

  const drawSegmentLocal = (x0: number, y0: number, x1: number, y1: number, strokeColor: string, strokeWidth: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    const rect = canvas.getBoundingClientRect();
    const pt = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    pendingPointsRef.current = [pt, { x: pt.x + 0.1, y: pt.y + 0.1 }];

    const strokeColor = tool === 'eraser' ? '#ffffff' : color;
    const strokeWidth = tool === 'eraser' ? lineWidth * 3 : lineWidth;
    drawSegmentLocal(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, strokeColor, strokeWidth);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const strokeColor = tool === 'eraser' ? '#ffffff' : color;
    const strokeWidth = tool === 'eraser' ? lineWidth * 3 : lineWidth;

    const nativeEvt = e.nativeEvent as PointerEvent;
    const coalesced = typeof nativeEvt.getCoalescedEvents === 'function'
      ? nativeEvt.getCoalescedEvents()
      : [nativeEvt];

    const eventsToProcess = coalesced.length > 0 ? coalesced : [nativeEvt];

    for (const ev of eventsToProcess) {
      const currentPoint = {
        x: ev.clientX - rect.left,
        y: ev.clientY - rect.top
      };
      drawSegmentLocal(
        lastPointRef.current.x,
        lastPointRef.current.y,
        currentPoint.x,
        currentPoint.y,
        strokeColor,
        strokeWidth
      );
      lastPointRef.current = currentPoint;
      pendingPointsRef.current.push(currentPoint);
    }

    if (!flushTimerRef.current) {
      flushTimerRef.current = setTimeout(() => {
        flushTimerRef.current = null;
        flushPendingPoints(strokeColor, strokeWidth, true);
      }, 28);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    isDrawingRef.current = false;
    lastPointRef.current = null;
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    const strokeColor = tool === 'eraser' ? '#ffffff' : color;
    const strokeWidth = tool === 'eraser' ? lineWidth * 3 : lineWidth;
    flushPendingPoints(strokeColor, strokeWidth, false);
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
    <div className="relative flex-1 h-full flex flex-col backdrop-blur-[12px] bg-[rgba(255,255,255,0.88)] rounded-[24px] overflow-hidden border-[1.5px] border-[rgba(255,255,255,0.9)] shadow-[0px_10px_32px_0px_rgba(139,92,246,0.18)]">
      {/* Top Toolbar (Glass Violet v1.0) */}
      <div className="h-14 bg-[rgba(139,92,246,0.10)] backdrop-blur-md border-b border-[#D8C6FF]/70 px-4 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
          {/* Pen / Eraser */}
          <div className="flex bg-white/80 rounded-[12px] p-1 border border-[#D8C6FF]">
            <button
              onClick={() => setTool('pen')}
              className={`p-2 rounded-[9px] transition-colors ${tool === 'pen' ? 'bg-[#8B5CF6] text-white shadow-2xs' : 'text-[#6A5E8E] hover:text-[#2B1F4B]'}`}
              title="Bút vẽ"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTool('eraser')}
              className={`p-2 rounded-[9px] transition-colors ${tool === 'eraser' ? 'bg-[#8B5CF6] text-white shadow-2xs' : 'text-[#6A5E8E] hover:text-[#2B1F4B]'}`}
              title="Cục tẩy"
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          <div className="h-6 w-px bg-[#D8C6FF] mx-1"></div>

          {/* Colors */}
          {tool === 'pen' && (
            <div className="flex items-center gap-1.5 bg-white/80 rounded-[12px] px-2 py-1 border border-[#D8C6FF]">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  className={`w-6 h-6 rounded-full transition-transform ${color === c.value ? 'scale-125 ring-2 ring-[#8B5CF6]' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
          )}

          {/* Stroke Widths */}
          <div className="flex items-center gap-1 bg-white/80 rounded-[12px] p-1 border border-[#D8C6FF]">
            {STROKE_WIDTHS.map((w) => (
              <button
                key={w}
                onClick={() => setLineWidth(w)}
                className={`w-7 h-7 rounded-[8px] flex items-center justify-center transition-colors ${lineWidth === w ? 'bg-[#8B5CF6] text-white' : 'text-[#6A5E8E] hover:text-[#2B1F4B]'}`}
                title={`Độ dày: ${w}px`}
              >
                <div 
                  className="rounded-full bg-current" 
                  style={{ width: `${Math.min(w * 1.5, 12)}px`, height: `${Math.min(w * 1.5, 12)}px` }} 
                />
              </button>
            ))}
          </div>

          <div className="h-6 w-px bg-[#D8C6FF] mx-1"></div>

          {/* Clear & Download */}
          <button
            onClick={handleClear}
            className="px-3 py-1.5 text-[#EF4444] bg-[rgba(239,68,68,0.12)] hover:bg-[rgba(239,68,68,0.2)] rounded-[10px] transition-colors flex items-center gap-1.5 text-xs font-semibold"
            title="Xóa toàn bộ bảng"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Xóa bảng</span>
          </button>

          <button
            onClick={handleDownload}
            className="px-3 py-1.5 text-[#5F34C7] bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] rounded-[10px] transition-colors flex items-center gap-1.5 text-xs font-semibold"
            title="Lưu ảnh bảng trắng"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Tải ảnh</span>
          </button>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="p-2 text-[#6A5E8E] hover:text-[#2B1F4B] hover:bg-[rgba(139,92,246,0.14)] rounded-[10px] transition-colors"
          title="Đóng bảng trắng"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 relative w-full h-full bg-white cursor-crosshair touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="absolute inset-0 w-full h-full touch-none"
        />
      </div>
    </div>
  );
};
