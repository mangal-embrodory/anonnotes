import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Mic,
  Music2,
  Square,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MoodKey } from '../types';
import { reelAudio, type ReelTrackId } from '../utils/reelAudio';
import { MOOD_MAP } from '../utils/thoughts';

export interface FacelessReelItem {
  id: string;
  mood: MoodKey;
  lines: readonly string[];
  trackId: ReelTrackId;
  trackTitle: string;
  lyricTag: string;
  timestampTag: string;
  tag: string;
}

export const FACELESS_REELS: readonly FacelessReelItem[] = [
  {
    id: 'reel-1',
    mood: '3am',
    lines: [
      'Some people stay in your mind',
      'long after they leave your screen.',
    ],
    trackId: 'midnight-pad',
    trackTitle: 'Midnight Pad',
    lyricTag: 'staying up past 2am',
    timestampTag: '00:18',
    tag: '01 / 04',
  },
  {
    id: 'reel-2',
    mood: 'confession',
    lines: [
      'રાત્રે ૩ વાગ્યે શાંતિમાં જ',
      'સાચો અવાજ સંભળાય છે.',
    ],
    trackId: 'rain-loop',
    trackTitle: 'Rain Loop',
    lyricTag: 'quiet window reflections',
    timestampTag: '00:34',
    tag: '02 / 04',
  },
  {
    id: 'reel-3',
    mood: 'good-vibe',
    lines: [
      'Phone on silent.',
      'Cool air. Warm chai.',
      'Nothing to prove tonight.',
    ],
    trackId: 'tape-drift',
    trackTitle: 'Tape Drift',
    lyricTag: 'warm chai & silence',
    timestampTag: '00:12',
    tag: '03 / 04',
  },
  {
    id: 'reel-4',
    mood: 'vent',
    lines: [
      'You are allowed to rest',
      'without turning it into',
      'an explanation.',
    ],
    trackId: 'slow-pulse',
    trackTitle: 'Slow Pulse',
    lyricTag: 'no explanations owed',
    timestampTag: '00:42',
    tag: '04 / 04',
  },
];

interface CustomAudioSource {
  kind: 'file' | 'mic';
  label: string;
  url: string;
  durationTag: string;
}

const MAX_MIC_SECONDS = 15;

const PRESET_LOOPS: ReadonlyArray<{ id: ReelTrackId; label: string }> = [
  { id: 'midnight-pad', label: 'Midnight Pad' },
  { id: 'rain-loop', label: 'Rain Loop' },
  { id: 'tape-drift', label: 'Tape Drift' },
  { id: 'slow-pulse', label: 'Slow Pulse' },
];

function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.min(MAX_MIC_SECONDS, sec));
  return `00:${String(clamped).padStart(2, '0')}`;
}

export function ReelsView() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLElement | null>>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  // Strictly muted by default for browser autoplay compatibility
  const [unmutedReelId, setUnmutedReelId] = useState<string | null>(null);
  const [selectedPresetByReel, setSelectedPresetByReel] = useState<Record<string, ReelTrackId>>({});
  const [customAudio, setCustomAudio] = useState<CustomAudioSource | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const stopCustomAudioEl = useCallback(() => {
    const el = audioElRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
  }, []);

  const stopMicStream = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Already stopped
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const stopAllAudio = useCallback(() => {
    reelAudio.stop();
    stopCustomAudioEl();
  }, [stopCustomAudioEl]);

  // Cleanup object URL, audio element, synth, and mic tracks on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
      stopMicStream();
    };
  }, [stopAllAudio, stopMicStream]);

  useEffect(() => {
    return () => {
      if (customAudio?.url) {
        URL.revokeObjectURL(customAudio.url);
      }
    };
  }, [customAudio]);

  // Track visible reel inside vertical snap container
  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root, threshold: [0.6] },
    );

    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Auto-mute when scrolling away from the active unmuted reel
  useEffect(() => {
    const activeReel = FACELESS_REELS[activeIndex];
    if (!activeReel || unmutedReelId !== activeReel.id) {
      stopAllAudio();
      if (unmutedReelId && activeReel && unmutedReelId !== activeReel.id) {
        setUnmutedReelId(null);
      }
      return;
    }

    if (customAudio && audioElRef.current) {
      reelAudio.stop();
      audioElRef.current.src = customAudio.url;
      audioElRef.current.loop = true;
      void audioElRef.current.play().catch(() => {
        setAudioNotice('Tap unmute again to start local audio playback.');
      });
    } else {
      stopCustomAudioEl();
      const presetId = selectedPresetByReel[activeReel.id] ?? activeReel.trackId;
      reelAudio.play(presetId);
    }
  }, [activeIndex, unmutedReelId, customAudio, selectedPresetByReel, stopAllAudio, stopCustomAudioEl]);

  const activeReel = FACELESS_REELS[activeIndex] ?? FACELESS_REELS[0];
  const activePresetId = selectedPresetByReel[activeReel.id] ?? activeReel.trackId;
  const activePresetLabel =
    PRESET_LOOPS.find((p) => p.id === activePresetId)?.label ?? activeReel.trackTitle;

  const handleToggleMute = (reel: FacelessReelItem) => {
    setAudioNotice(null);
    if (unmutedReelId === reel.id) {
      stopAllAudio();
      setUnmutedReelId(null);
    } else {
      setUnmutedReelId(reel.id);
    }
  };

  const handlePickLocalFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg)$/i.test(file.name)) {
      setAudioNotice('Please select a valid MP3 or WAV audio file.');
      return;
    }

    setAudioNotice(null);
    stopAllAudio();
    const url = URL.createObjectURL(file);
    setCustomAudio({
      kind: 'file',
      label: file.name.replace(/\.[^.]+$/, ''),
      url,
      durationTag: 'local file',
    });
    setUnmutedReelId(activeReel.id);
  };

  const handleToggleMicRecord = async () => {
    setAudioNotice(null);
    if (isRecording) {
      stopMicStream();
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setAudioNotice('Microphone recording is not supported in this browser. Use MP3/WAV or a preset loop.');
      return;
    }

    try {
      stopAllAudio();
      setUnmutedReelId(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      let elapsed = 0;
      setRecordSeconds(0);
      setIsRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        chunksRef.current = [];
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setCustomAudio({
            kind: 'mic',
            label: 'Mic voice preview',
            url,
            durationTag: formatSeconds(elapsed || 1),
          });
          setAudioNotice('Recorded locally. Tap Unmute to preview on this reel.');
        }
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        setIsRecording(false);
      };

      recorder.start();
      recordTimerRef.current = window.setInterval(() => {
        elapsed += 1;
        setRecordSeconds(elapsed);
        if (elapsed >= MAX_MIC_SECONDS) {
          stopMicStream();
        }
      }, 1000);
    } catch {
      setIsRecording(false);
      setAudioNotice('Microphone permission was denied. Pick an MP3/WAV or preset loop instead.');
    }
  };

  const handleClearCustomAudio = () => {
    stopCustomAudioEl();
    setCustomAudio(null);
    setAudioNotice(null);
  };

  const handleSelectPreset = (presetId: ReelTrackId) => {
    setAudioNotice(null);
    setCustomAudio(null);
    setSelectedPresetByReel((prev) => ({
      ...prev,
      [activeReel.id]: presetId,
    }));
    if (unmutedReelId === activeReel.id) {
      reelAudio.play(presetId);
    }
  };

  const scrollToSlide = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(FACELESS_REELS.length - 1, targetIdx));
    const el = slideRefs.current[clamped];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-12 lg:pb-0">
      {/* Hidden local audio preview element & file input */}
      <audio ref={audioElRef} className="hidden" preload="none" />
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/mpeg,audio/wav,.mp3,.wav,audio/*"
        onChange={handlePickLocalFile}
        className="hidden"
        aria-label="Choose local MP3 or WAV audio file"
      />

      {/* Quiet header */}
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#F2F2F2]">
            Reels
          </h2>
          <p className="mt-0.5 text-[13px] text-[#8A8A8E]">
            Vertical 9:16 faceless loops. Add local audio, record 15s, or use a preset loop.
          </p>
        </div>
        <span className="tabular-nums text-[12px] text-[#5C5C62] whitespace-nowrap shrink-0">
          {activeIndex + 1} / {FACELESS_REELS.length}
        </span>
      </div>

      {/* Main layout: 9:16 swipeable stage + audio dock */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,390px)_1fr] gap-6 lg:gap-8 items-start">
        <div className="flex items-center justify-center lg:justify-start gap-3">
          <div
            ref={containerRef}
            data-testid="reels-snap-container"
            className="no-scrollbar w-full max-w-[360px] h-[calc(100dvh-250px)] lg:h-[calc(100dvh-165px)] min-h-[460px] max-h-[640px] overflow-y-auto snap-y snap-mandatory rounded-[28px] border border-[#262629] bg-[#0B0B0C]"
          >
            {FACELESS_REELS.map((reel, idx) => {
              const mood = MOOD_MAP[reel.mood];
              const isUnmuted = unmutedReelId === reel.id;
              const isActive = activeIndex === idx;
              const trackTitle =
                customAudio && isActive
                  ? customAudio.label
                  : (PRESET_LOOPS.find((p) => p.id === (selectedPresetByReel[reel.id] ?? reel.trackId))?.label ??
                    reel.trackTitle);
              const timestampTag =
                customAudio && isActive ? customAudio.durationTag : reel.timestampTag;

              return (
                <article
                  key={reel.id}
                  ref={(el) => {
                    slideRefs.current[idx] = el;
                  }}
                  data-index={idx}
                  aria-label={`Reel ${idx + 1} of ${FACELESS_REELS.length}: ${reel.lines.join(' ')}`}
                  className="relative w-full h-full snap-start snap-always overflow-hidden bg-[#141416] flex flex-col justify-between p-6 select-none"
                >
                  {/* Drifting monochrome vignette */}
                  <div
                    aria-hidden="true"
                    className="reel-drift pointer-events-none absolute -inset-[12%] bg-[radial-gradient(circle_at_50%_42%,rgba(255,255,255,0.085),rgba(11,11,12,0.92)_68%)]"
                  />

                  {/* Subtle film-grain layer */}
                  <div
                    aria-hidden="true"
                    className="film-grain pointer-events-none absolute -inset-[10%] opacity-[0.14] mix-blend-screen"
                  />

                  {/* Top chrome (zero profile, zero face) */}
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <span className="text-[12px] font-semibold tracking-[-0.02em] text-[#F2F2F2]">
                      AnonNotes
                    </span>
                    <span className="flex items-center gap-1.5 text-[11.5px] text-[#8A8A8E]">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${mood.dotClass}`}
                        aria-hidden="true"
                      />
                      <span>{mood.label}</span>
                    </span>
                  </div>

                  {/* Animated faceless typography */}
                  <div className="relative z-10 my-auto flex flex-col gap-3">
                    {reel.lines.map((line, lineIdx) => (
                      <p
                        key={line}
                        style={{
                          animationDelay: isActive ? `${lineIdx * 240}ms` : '0ms',
                        }}
                        className={`reel-line-rise text-[23px] sm:text-[25px] font-medium leading-[1.42] tracking-[-0.02em] text-[#F2F2F2] ${
                          lineIdx === reel.lines.length - 1 ? 'text-[#D4D4D8]' : ''
                        }`}
                      >
                        {line}
                      </p>
                    ))}
                  </div>

                  {/* Bottom track title + lyric/timestamp tag + mute/unmute toggle */}
                  <div className="relative z-10 flex items-end justify-between gap-3 pt-4 border-t border-[#262629]/80">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#F2F2F2]">
                        <Music2 className="w-3 h-3 text-[#8A8A8E] shrink-0" aria-hidden="true" />
                        <span className="truncate">{trackTitle}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#8A8A8E] truncate">
                        <span>{reel.lyricTag}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{timestampTag}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleMute(reel)}
                      aria-pressed={isUnmuted}
                      aria-label={
                        isUnmuted
                          ? `Mute ${trackTitle} on reel ${idx + 1}`
                          : `Unmute ${trackTitle} on reel ${idx + 1}`
                      }
                      className={`min-h-[36px] px-3 rounded-full border text-[11.5px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        isUnmuted
                          ? 'bg-[#F2F2F2] text-[#0B0B0C] border-[#F2F2F2]'
                          : 'bg-[#0B0B0C]/85 text-[#D4D4D8] border-[#3A3A3F] hover:text-[#F2F2F2] hover:border-[#5C5C62]'
                      }`}
                    >
                      {isUnmuted ? (
                        <>
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sound On</span>
                        </>
                      ) : (
                        <>
                          <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Muted</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop step arrows */}
          <div className="hidden sm:flex flex-col gap-2">
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous reel"
              className="w-9 h-9 rounded-full bg-[#141416] border border-[#262629] hover:border-[#3A3A3F] text-[#D4D4D8] flex items-center justify-center transition-colors disabled:opacity-35"
            >
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex + 1)}
              disabled={activeIndex === FACELESS_REELS.length - 1}
              aria-label="Next reel"
              className="w-9 h-9 rounded-full bg-[#141416] border border-[#262629] hover:border-[#3A3A3F] text-[#D4D4D8] flex items-center justify-center transition-colors disabled:opacity-35"
            >
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Reels Audio Dock: Local MP3/WAV picker, 15s mic preview, preset loop fallback */}
        <section
          aria-label="Reels audio controls"
          className="bg-[#141416] border border-[#262629] rounded-2xl p-5 flex flex-col gap-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11.5px] font-medium text-[#8A8A8E]">
                Active track · Reel {activeIndex + 1}
              </span>
              <h3 className="mt-1 text-[16px] font-medium text-[#F2F2F2] truncate">
                {customAudio ? customAudio.label : activePresetLabel}
              </h3>
              <p className="mt-0.5 text-[12px] text-[#8A8A8E]">
                <span>{activeReel.lyricTag}</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">
                  {customAudio ? customAudio.durationTag : activeReel.timestampTag}
                </span>
              </p>
            </div>
            {customAudio && (
              <button
                type="button"
                onClick={handleClearCustomAudio}
                aria-label="Clear custom audio and return to preset loop"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#1E1E22] transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Local MP3/WAV picker & 15s MediaRecorder mic option */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-11 px-4 rounded-xl bg-[#0B0B0C] border border-[#262629] hover:border-[#3A3A3F] text-[#F2F2F2] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pick MP3 / WAV</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMicRecord}
              aria-pressed={isRecording}
              className={`h-11 px-4 rounded-xl border text-[13px] font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                isRecording
                  ? 'bg-[#F2F2F2] text-[#0B0B0C] border-[#F2F2F2]'
                  : 'bg-[#0B0B0C] border-[#262629] hover:border-[#3A3A3F] text-[#F2F2F2]'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span className="tabular-nums">
                    Stop · {formatSeconds(recordSeconds)} / 00:15
                  </span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Record 15s Mic</span>
                </>
              )}
            </button>
          </div>

          {audioNotice && (
            <p
              role="status"
              className="rounded-xl bg-[#0B0B0C] border border-[#262629] px-3.5 py-2.5 text-[12px] leading-[1.5] text-[#D4D4D8]"
            >
              {audioNotice}
            </p>
          )}

          {/* Preset loop fallback */}
          <div className="pt-4 border-t border-[#262629]/70">
            <span className="block text-[11.5px] font-medium text-[#8A8A8E] mb-2.5">
              Preset loop fallback
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESET_LOOPS.map((preset) => {
                const isSelected = !customAudio && activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`h-9 px-3 rounded-lg border text-[12px] font-medium transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#222226] text-[#F2F2F2] border-[#5C5C62]'
                        : 'bg-[#0B0B0C] text-[#8A8A8E] border-[#262629] hover:text-[#F2F2F2]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11.5px] text-[#5C5C62] leading-[1.55]">
            Audio previews stay strictly on this device, start muted, and stop automatically when you leave Reels. Posts remain silent.
          </p>
        </section>
      </div>
    </div>
  );
}
