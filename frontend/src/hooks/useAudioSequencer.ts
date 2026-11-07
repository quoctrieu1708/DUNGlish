import { useState, useRef, useEffect, useCallback } from 'react';
import { ExamDeliveryMode } from '../types';

export type SequencerPhase =
  | 'IDLE'             // Chưa phát
  | 'PLAYING_SECTION'  // Đang phát file audio của Section hiện hành
  | 'SECTION_BREAK'    // Đang đếm ngược 30 giây nghỉ chuyển Section (Exam Mode)
  | 'FINAL_REVIEW'     // Đang đếm ngược 120 giây kiểm tra bài cuối cùng sau Section 4 (Exam Mode)
  | 'COMPLETED';       // Đã hoàn thành toàn bộ luồng nghe

export interface SectionAudioTrack {
  sectionOrder: number; // 1 | 2 | 3 | 4
  title: string;
  audioUrl: string;
  durationSec?: number;
}

export interface UseAudioSequencerOptions {
  mode: ExamDeliveryMode;
  sections: SectionAudioTrack[];
  breakDurationSec?: number;  // Mặc định: 30 giây
  reviewDurationSec?: number; // Mặc định: 120 giây (2 phút)
  onAutoSubmit: () => void | Promise<void>;
  onSectionChange?: (sectionOrder: number) => void;
}

export function useAudioSequencer({
  mode,
  sections,
  breakDurationSec = 30,
  reviewDurationSec = 120,
  onAutoSubmit,
  onSectionChange,
}: UseAudioSequencerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [activeAudioSectionOrder, setActiveAudioSectionOrder] = useState<number>(
    sections[0]?.sectionOrder ?? 1
  );
  const [viewingSectionOrder, setViewingSectionOrder] = useState<number>(
    sections[0]?.sectionOrder ?? 1
  );

  const [phase, setPhase] = useState<SequencerPhase>('IDLE');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRateState] = useState<0.8 | 1.0 | 1.25>(1.0);
  const [countdownSec, setCountdownSec] = useState<number>(0);
  const [completedAudioSections, setCompletedAudioSections] = useState<number[]>([]);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const getTrackByOrder = useCallback(
    (order: number) => sections.find((s) => s.sectionOrder === order),
    [sections]
  );

  const loadAndPlaySectionAudio = useCallback(
    async (sectionOrder: number, autoPlay = true, startAtSec = 0) => {
      const track = getTrackByOrder(sectionOrder);
      if (!track) return;

      clearCountdown();
      setActiveAudioSectionOrder(sectionOrder);
      setViewingSectionOrder(sectionOrder);
      onSectionChange?.(sectionOrder);

      const audio = audioRef.current;
      if (!audio) return;

      if (track.audioUrl) {
        if (audio.src !== track.audioUrl) {
          audio.src = track.audioUrl;
          audio.load();
        }
        audio.playbackRate = mode === 'EXAM' ? 1.0 : playbackRate;
        try {
          audio.currentTime = startAtSec;
        } catch {
          // Wait for metadata if needed
        }
        setCurrentTime(startAtSec);

        if (autoPlay) {
          setPhase('PLAYING_SECTION');
          try {
            await audio.play();
            setIsPlaying(true);
          } catch (err) {
            console.warn('Audio play interrupted or requires user gesture:', err);
            setIsPlaying(false);
          }
        }
      } else {
        setPhase('PLAYING_SECTION');
        setIsPlaying(false);
      }
    },
    [clearCountdown, getTrackByOrder, mode, onSectionChange, playbackRate]
  );

  const startCountdown = useCallback(
    (seconds: number, nextPhase: 'SECTION_BREAK' | 'FINAL_REVIEW', onComplete: () => void) => {
      clearCountdown();
      setPhase(nextPhase);
      setCountdownSec(seconds);

      countdownTimerRef.current = setInterval(() => {
        setCountdownSec((prev) => {
          if (prev <= 1) {
            clearCountdown();
            onComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [clearCountdown]
  );

  const handleAudioEnded = useCallback(() => {
    setIsPlaying(false);
    setCompletedAudioSections((prev) =>
      prev.includes(activeAudioSectionOrder) ? prev : [...prev, activeAudioSectionOrder]
    );

    if (mode === 'PRACTICE') {
      return;
    }

    const currentIndex = sections.findIndex((s) => s.sectionOrder === activeAudioSectionOrder);
    const nextTrack = currentIndex >= 0 ? sections[currentIndex + 1] : undefined;

    if (nextTrack) {
      startCountdown(breakDurationSec, 'SECTION_BREAK', () => {
        loadAndPlaySectionAudio(nextTrack.sectionOrder, true, 0);
      });
    } else {
      startCountdown(reviewDurationSec, 'FINAL_REVIEW', () => {
        setPhase('COMPLETED');
        onAutoSubmit();
      });
    }
  }, [
    activeAudioSectionOrder,
    breakDurationSec,
    loadAndPlaySectionAudio,
    mode,
    onAutoSubmit,
    reviewDurationSec,
    sections,
    startCountdown,
  ]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      clearCountdown();
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, [clearCountdown]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.addEventListener('ended', handleAudioEnded);
    return () => {
      audio.removeEventListener('ended', handleAudioEnded);
    };
  }, [handleAudioEnded]);

  const startSequencer = useCallback(() => {
    const firstOrder = sections[0]?.sectionOrder ?? 1;
    loadAndPlaySectionAudio(firstOrder, true, 0);
  }, [loadAndPlaySectionAudio, sections]);

  const switchViewingSection = useCallback(
    (targetSectionOrder: number) => {
      setViewingSectionOrder(targetSectionOrder);
      onSectionChange?.(targetSectionOrder);

      if (mode === 'PRACTICE') {
        loadAndPlaySectionAudio(targetSectionOrder, false, 0);
      }
    },
    [loadAndPlaySectionAudio, mode, onSectionChange]
  );

  // Cho phép chuyển nhanh sang Section kế tiếp (nếu giáo viên/học viên test hoặc khi file audio mẫu chưa nạp)
  const skipToNextSectionInExam = useCallback(() => {
    handleAudioEnded();
  }, [handleAudioEnded]);

  const togglePlayPause = useCallback(async () => {
    if (mode === 'EXAM') return;
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch (e) {
        console.warn('Cannot play audio:', e);
      }
    } else {
      audio.pause();
    }
  }, [mode]);

  const seekTo = useCallback(
    (timeSec: number) => {
      if (mode === 'EXAM') return;
      const audio = audioRef.current;
      if (!audio) return;
      audio.currentTime = Math.max(0, Math.min(timeSec, audio.duration || timeSec));
      setCurrentTime(audio.currentTime);
    },
    [mode]
  );

  const setPlaybackRate = useCallback(
    (rate: 0.8 | 1.0 | 1.25) => {
      if (mode === 'EXAM') return;
      setPlaybackRateState(rate);
      if (audioRef.current) {
        audioRef.current.playbackRate = rate;
      }
    },
    [mode]
  );

  const seekToClue = useCallback(
    (sectionOrder: number, timestampSec: number) => {
      if (mode === 'EXAM' && phase !== 'COMPLETED') return;
      loadAndPlaySectionAudio(sectionOrder, true, timestampSec);
    },
    [loadAndPlaySectionAudio, mode, phase]
  );

  return {
    phase,
    isControlsLocked: mode === 'EXAM' && phase !== 'COMPLETED',
    activeAudioSectionOrder,
    viewingSectionOrder,
    completedAudioSections,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    countdownSec,
    startSequencer,
    switchViewingSection,
    skipToNextSectionInExam,
    togglePlayPause,
    seekTo,
    setPlaybackRate,
    seekToClue,
  };
}
