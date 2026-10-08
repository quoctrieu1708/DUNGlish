import React, { useState, useEffect, useRef } from 'react';
import { Mic, Volume2, Video, Settings2, X, Check, Play, RefreshCw, Sparkles, Radio } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { MicMode } from '../../hooks/useWebRTC';

interface DeviceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAudioInputId: string;
  selectedAudioOutputId: string;
  selectedVideoInputId: string;
  micMode?: MicMode;
  onSelectAudioInput: (deviceId: string) => void;
  onSelectAudioOutput: (deviceId: string) => void;
  onSelectVideoInput: (deviceId: string) => void;
  onSelectMicMode?: (mode: MicMode) => void;
}

export const DeviceSettingsModal: React.FC<DeviceSettingsModalProps> = ({
  isOpen,
  onClose,
  selectedAudioInputId,
  selectedAudioOutputId,
  selectedVideoInputId,
  micMode = 'voice_isolation',
  onSelectAudioInput,
  onSelectAudioOutput,
  onSelectVideoInput,
  onSelectMicMode,
}) => {
  const [audioInputDevices, setAudioInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioOutputDevices, setAudioOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [videoInputDevices, setVideoInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [micVolume, setMicVolume] = useState<number>(0);
  const [isPlayingTestSound, setIsPlayingTestSound] = useState(false);

  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const previewStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Enumerate all devices
  const loadDevices = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        return;
      }
      // Ensure permissions have been requested to get labels
      if (navigator.mediaDevices.getUserMedia) {
        await navigator.mediaDevices.getUserMedia({ audio: true, video: true }).catch(() => {});
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      const audioInputs = devices.filter(d => d.kind === 'audioinput');
      const audioOutputs = devices.filter(d => d.kind === 'audiooutput');
      const videoInputs = devices.filter(d => d.kind === 'videoinput');

      setAudioInputDevices(audioInputs);
      setAudioOutputDevices(audioOutputs);
      setVideoInputDevices(videoInputs);

      // Auto-select first device if none selected
      if (!selectedAudioInputId && audioInputs.length > 0) {
        onSelectAudioInput(audioInputs[0].deviceId);
      }
      if (!selectedAudioOutputId && audioOutputs.length > 0) {
        onSelectAudioOutput(audioOutputs[0].deviceId);
      }
      if (!selectedVideoInputId && videoInputs.length > 0) {
        onSelectVideoInput(videoInputs[0].deviceId);
      }
    } catch (err) {
      console.warn('Failed to enumerate media devices:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDevices();
      startCameraPreview(selectedVideoInputId);
      startMicVisualizer(selectedAudioInputId);
    } else {
      stopCameraPreview();
      stopMicVisualizer();
    }

    return () => {
      stopCameraPreview();
      stopMicVisualizer();
    };
  }, [isOpen]);

  // Restart camera preview when device changes
  const startCameraPreview = async (deviceId?: string) => {
    stopCameraPreview();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 360 } } : true
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      previewStreamRef.current = stream;
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
        previewVideoRef.current.play().catch(() => {});
      }
    } catch (err) {
      console.warn('Cannot start camera preview:', err);
    }
  };

  const stopCameraPreview = () => {
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach(t => t.stop());
      previewStreamRef.current = null;
    }
  };

  // Mic Volume Meter using Web Audio Analyser
  const startMicVisualizer = async (deviceId?: string) => {
    stopMicVisualizer();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try {
      const constraints: MediaStreamConstraints = {
        audio: deviceId ? { deviceId: { exact: deviceId } } : true
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.5;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const volumePercent = Math.min(100, Math.round((average / 128) * 100));
        setMicVolume(volumePercent);
        animationFrameRef.current = requestAnimationFrame(checkVolume);
      };

      checkVolume();
    } catch (err) {
      console.warn('Cannot start mic visualizer:', err);
    }
  };

  const stopMicVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      try { audioContextRef.current.close(); } catch {}
      audioContextRef.current = null;
    }
    setMicVolume(0);
  };

  // Play test sound through selected audio output
  const handlePlayTestSound = () => {
    if (isPlayingTestSound) return;
    setIsPlayingTestSound(true);

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();

      // Play pleasant two-tone chime (523Hz -> 659Hz)
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };

      playTone(523.25, 0, 0.25); // C5
      playTone(659.25, 0.15, 0.4); // E5
      playTone(783.99, 0.3, 0.6); // G5

      setTimeout(() => {
        setIsPlayingTestSound(false);
        try { ctx.close(); } catch {}
      }, 1000);
    } catch (e) {
      setIsPlayingTestSound(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cài đặt Âm thanh & Video" size="lg">
      <div className="space-y-6">
        {/* 1. Microphone Settings */}
        <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-purple-100">
          <div className="flex items-center gap-2 mb-3 text-slate-800 font-semibold text-sm">
            <Mic className="w-4 h-4 text-purple-600" />
            <span>Microphone (Đầu vào âm thanh)</span>
          </div>

          <div className="space-y-3">
            <select
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
              value={selectedAudioInputId}
              onChange={(e) => {
                onSelectAudioInput(e.target.value);
                startMicVisualizer(e.target.value);
              }}
            >
              {audioInputDevices.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Microphone ${idx + 1}`}
                </option>
              ))}
              {audioInputDevices.length === 0 && (
                <option value="">Không tìm thấy microphone</option>
              )}
            </select>

            {/* Live Volume Meter */}
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Âm lượng thu âm:</span>
                <span>{micVolume}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 transition-all duration-75 rounded-full"
                  style={{ width: `${micVolume}%` }}
                />
              </div>
            </div>

            {/* Microphone Processing Mode Selector */}
            {onSelectMicMode && (
              <div className="pt-3 border-t border-slate-200/80">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Chế độ xử lý giọng nói
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectMicMode('voice_isolation')}
                    className={cn(
                      "flex flex-col text-left p-3 rounded-xl border transition-all relative",
                      micMode === 'voice_isolation'
                        ? "bg-purple-50/90 border-purple-400 ring-2 ring-purple-400/30 shadow-xs"
                        : "bg-white border-slate-200 hover:border-purple-200 hover:bg-slate-50/50"
                    )}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-900">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        <span>Tách giọng nói</span>
                      </div>
                      <span className="text-[9px] bg-purple-600 text-white font-bold px-1.5 py-0.5 rounded-full">
                        Tối ưu
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-tight">
                      Khử tạp âm, lọc tiếng quạt và bàn phím, làm nổi bật giọng nói.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectMicMode('standard')}
                    className={cn(
                      "flex flex-col text-left p-3 rounded-xl border transition-all relative",
                      micMode === 'standard'
                        ? "bg-purple-50/90 border-purple-400 ring-2 ring-purple-400/30 shadow-xs"
                        : "bg-white border-slate-200 hover:border-purple-200 hover:bg-slate-50/50"
                    )}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-900">
                        <Mic className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Tiêu chuẩn</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-tight">
                      Khử vọng và lọc ồn cơ bản, cân bằng âm thanh lớp học.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectMicMode('wide_spectrum')}
                    className={cn(
                      "flex flex-col text-left p-3 rounded-xl border transition-all relative",
                      micMode === 'wide_spectrum'
                        ? "bg-purple-50/90 border-purple-400 ring-2 ring-purple-400/30 shadow-xs"
                        : "bg-white border-slate-200 hover:border-purple-200 hover:bg-slate-50/50"
                    )}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-900">
                        <Radio className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Mở rộng</span>
                      </div>
                      <span className="text-[9px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded-full">
                        Studio
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-tight">
                      Thu toàn bộ dải âm tự nhiên, thích hợp phát nhạc hoặc luyện âm.
                    </p>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. Speaker / Audio Output Settings */}
        <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-purple-100">
          <div className="flex items-center gap-2 mb-3 text-slate-800 font-semibold text-sm">
            <Volume2 className="w-4 h-4 text-purple-600" />
            <span>Loa / Tai nghe (Đầu ra âm thanh)</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
              value={selectedAudioOutputId}
              onChange={(e) => onSelectAudioOutput(e.target.value)}
            >
              {audioOutputDevices.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Loa / Tai nghe ${idx + 1}`}
                </option>
              ))}
              {audioOutputDevices.length === 0 && (
                <option value="default">Loa mặc định hệ thống</option>
              )}
            </select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Play className={`w-3.5 h-3.5 ${isPlayingTestSound ? 'animate-spin text-purple-600' : ''}`} />}
              onClick={handlePlayTestSound}
              disabled={isPlayingTestSound}
              className="shrink-0 text-purple-700 border-purple-200 hover:bg-purple-50"
            >
              {isPlayingTestSound ? 'Đang phát...' : 'Thử âm thanh'}
            </Button>
          </div>
        </div>

        {/* 3. Camera / Video Input Settings */}
        <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-purple-100">
          <div className="flex items-center gap-2 mb-3 text-slate-800 font-semibold text-sm">
            <Video className="w-4 h-4 text-purple-600" />
            <span>Camera (Đầu vào video)</span>
          </div>

          <div className="space-y-3">
            <select
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
              value={selectedVideoInputId}
              onChange={(e) => {
                onSelectVideoInput(e.target.value);
                startCameraPreview(e.target.value);
              }}
            >
              {videoInputDevices.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Camera ${idx + 1}`}
                </option>
              ))}
              {videoInputDevices.length === 0 && (
                <option value="">Không tìm thấy camera</option>
              )}
            </select>

            {/* Video Preview Box */}
            <div className="relative aspect-video max-w-sm mx-auto bg-black rounded-xl overflow-hidden border border-slate-200 shadow-inner flex items-center justify-center">
              <video
                ref={previewVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              <span className="absolute bottom-2 left-2 text-[10px] bg-black/60 backdrop-blur-xs text-white px-2 py-0.5 rounded-md">
                Xem trước góc máy
              </span>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex justify-between items-center pt-2">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={loadDevices}
            className="text-slate-500 hover:text-purple-600"
          >
            Làm mới danh sách thiết bị
          </Button>

          <Button
            onClick={onClose}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6"
          >
            Áp dụng & Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
};
