import React from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Beat } from '../comic.schema';

interface TimelineControlsProps {
  currentTime: number;
  durationSec: number;
  isPlaying: boolean;
  speed: number;
  isMuted: boolean;
  tension: number;
  beats: Beat[];
  snapshotAt: number[];
  onTogglePlay: () => void;
  onReset: () => void;
  onSeek: (t: number) => void;
  onSpeedChange: (s: number) => void;
  onToggleMute: () => void;
}

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const TimelineControls: React.FC<TimelineControlsProps> = ({
  currentTime,
  durationSec,
  isPlaying,
  speed,
  isMuted,
  tension,
  beats,
  snapshotAt,
  onTogglePlay,
  onReset,
  onSeek,
  onSpeedChange,
  onToggleMute,
}) => {
  const progressPct = durationSec > 0 ? Math.min(100, (currentTime / durationSec) * 100) : 0;

  return (
    <div className="cristal-panel rounded-xl px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Botones de transporte */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pausar' : 'Recitar Poema'}
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reiniciar al segundo 0"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Inicio
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Activar voz en español y música 432 Hz' : 'Silenciar voz y música'}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-sky-400" />
            )}
            Voz + 432 Hz
          </button>
        </div>

        {/* Tiempo y tensión */}
        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-slate-300">
          <span>
            {formatSec(currentTime)} <span className="text-slate-600">/</span> {formatSec(durationSec)}
          </span>
          <span className="text-slate-600">·</span>
          <span>
            Tensión{' '}
            <strong className={tension >= 0.75 ? 'text-amber-400' : 'text-sky-400'}>
              {(tension * 100).toFixed(0)}%
            </strong>
          </span>
          <span className="text-slate-600">·</span>
          <div className="flex items-center gap-1">
            {[0.5, 1, 2, 4].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => onSpeedChange(val)}
                className={`rounded px-2 py-1 text-xs transition-colors ${
                  speed === val
                    ? 'bg-slate-700 font-semibold text-white'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                }`}
              >
                {val}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Línea de tiempo con marcadores de beats y snapshots */}
      <div className="relative mt-4 pt-1">
        <div className="relative h-2 w-full rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-amber-400 to-rose-500"
            style={{ width: `${progressPct}%` }}
          />
          {beats.map((b, idx) => {
            const left = durationSec > 0 ? (b.t / durationSec) * 100 : 0;
            return (
              <button
                key={`${b.t}-${idx}`}
                type="button"
                onClick={() => onSeek(b.t)}
                title={`${formatSec(b.t)} · Acto ${b.act}: ${b.label}`}
                style={{ left: `${left}%` }}
                className="absolute top-1/2 h-3 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300/80 transition-transform hover:scale-150"
              />
            );
          })}
          {snapshotAt.map((s) => {
            const left = durationSec > 0 ? (s / durationSec) * 100 : 0;
            return (
              <span
                key={`snap-${s}`}
                style={{ left: `${left}%` }}
                className="pointer-events-none absolute -bottom-2.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-sky-400/70"
              />
            );
          })}
        </div>

        <input
          type="range"
          min={0}
          max={durationSec}
          step={0.1}
          value={currentTime}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Posición de reproducción"
          className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
        />
      </div>
    </div>
  );
};
