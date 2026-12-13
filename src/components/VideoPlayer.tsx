import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ClipEmbedType } from '../types/index';
import { formatDuration, isSafeMediaUrl, normalizeEmbedUrl } from '../lib/validation';

interface VideoPlayerProps {
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
  embedType: ClipEmbedType;
  onFirstPlay?: () => void;
}

export function VideoPlayer({
  title,
  videoUrl,
  thumbnailUrl,
  embedType,
  onFirstPlay,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [hasTriggeredPlay, setHasTriggeredPlay] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!isSafeMediaUrl(videoUrl)) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-[#111117] border border-rose-500/30 flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-8 h-8 text-rose-400 mb-3" />
        <p className="text-sm font-medium text-white mb-1">Invalid Media Source</p>
        <p className="text-xs text-zinc-400">
          Only secure HTTPS authorized video files or permitted embeds are allowed.
        </p>
      </div>
    );
  }

  if (embedType === 'embed') {
    const safeEmbed = normalizeEmbedUrl(videoUrl);
    if (!safeEmbed) {
      return (
        <div className="aspect-video w-full rounded-2xl bg-[#111117] border border-rose-500/30 flex flex-col items-center justify-center p-6 text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-3" />
          <p className="text-sm font-medium text-white mb-1">Unsupported Embed Host</p>
          <p className="text-xs text-zinc-400">
            Permitted embed sources are YouTube (nocookie), Vimeo, and Internet Archive.
          </p>
        </div>
      );
    }

    return (
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/10">
        <iframe
          src={safeEmbed}
          title={title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => {
            if (!hasTriggeredPlay) {
              setHasTriggeredPlay(true);
              onFirstPlay?.();
            }
          }}
        />
      </div>
    );
  }

  function triggerPlayCount() {
    if (!hasTriggeredPlay) {
      setHasTriggeredPlay(true);
      onFirstPlay?.();
    }
  }

  function togglePlay() {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => {
        setIsPlaying(true);
        triggerPlayCount();
      }).catch(() => {
        setMediaError('Unable to start video playback. Check the media source or format.');
      });
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const vid = videoRef.current;
    if (!vid) return;
    const nextTime = Number(e.target.value);
    vid.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function handleVolumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const vid = videoRef.current;
    const val = Number(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (vid) {
      vid.volume = val;
      vid.muted = val === 0;
    }
  }

  function toggleMute() {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !isMuted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      vid.volume = 0.7;
      setVolume(0.7);
    }
  }

  function cyclePlaybackRate() {
    const rates = [1, 1.25, 1.5, 2, 0.5];
    const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(nextRate);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextRate;
    }
  }

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function retryLoad() {
    setMediaError(null);
    const vid = videoRef.current;
    if (vid) {
      vid.load();
    }
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/10 group select-none"
    >
      <video
        ref={videoRef}
        src={videoUrl}
        poster={isSafeMediaUrl(thumbnailUrl) ? thumbnailUrl : undefined}
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setMediaError(null);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => {
          setIsPlaying(true);
          triggerPlayCount();
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() =>
          setMediaError(
            'This video file could not be loaded or uses an unsupported codec.',
          )
        }
        className="w-full h-full object-contain cursor-pointer"
      />

      {mediaError && (
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 text-center z-20">
          <AlertCircle className="w-9 h-9 text-rose-400 mb-3" />
          <p className="text-sm font-medium text-white mb-1">Playback Error</p>
          <p className="text-xs text-zinc-400 max-w-md mb-4">{mediaError}</p>
          <button
            type="button"
            onClick={retryLoad}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry Stream
          </button>
        </div>
      )}

      {!isPlaying && !mediaError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play clip"
          className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition-colors z-10"
        >
          <span className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-xl transition-transform hover:scale-105">
            <Play className="w-7 h-7 fill-current ml-0.5" />
          </span>
        </button>
      )}

      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 pb-3 pt-8 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
        <div className="relative flex items-center mb-2.5">
          <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-rose-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Seek video timeline"
            className="absolute inset-0 w-full h-4 opacity-0 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white hover:bg-white/10 transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-200 hover:bg-white/10 transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume"
                className="w-16 sm:w-20 accent-violet-500 cursor-pointer"
              />
            </div>

            <span className="text-xs font-mono tabular-nums text-zinc-300 whitespace-nowrap">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cyclePlaybackRate}
              className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-zinc-200 hover:bg-white/10 transition-colors"
              title="Playback speed"
            >
              {playbackRate}x
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-200 hover:bg-white/10 transition-colors"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
