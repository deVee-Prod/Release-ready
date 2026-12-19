'use client';

import { Heart, Play, SkipBack, SkipForward, MoreHorizontal } from 'lucide-react';

export type PreviewMode = 'crop' | 'spotify' | 'apple' | 'story';

interface ArtworkDisplayProps {
  imageUrl: string;
  imageSize: { width: number; height: number };
  zoom: number;
  offset: { x: number; y: number };
  addSignature: boolean;
  isDragging?: boolean;
  className?: string;
}

export function CroppedArtworkDisplay({
  imageUrl,
  imageSize,
  zoom,
  offset,
  addSignature,
  isDragging = false,
  className = '',
}: ArtworkDisplayProps) {
  const pctW = Math.max(1, imageSize.width / imageSize.height) * zoom * 100;
  const pctH = Math.max(1, imageSize.height / imageSize.width) * zoom * 100;
  const left = (100 - pctW) * offset.x;
  const top = (100 - pctH) * offset.y;

  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt="Cropped cover preview"
        draggable={false}
        style={{
          position: 'absolute',
          width: `${pctW}%`,
          height: `${pctH}%`,
          left: `${left}%`,
          top: `${top}%`,
          transition: isDragging ? 'none' : 'all 0.12s ease-out',
        }}
        className="max-w-none pointer-events-none select-none"
      />
      {addSignature && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/deVee Sign Transperent.png"
          alt=""
          className="pointer-events-none absolute bottom-[3%] right-[3%] w-[10.7%] opacity-80 select-none"
          style={{ transform: 'rotate(-8deg)' }}
        />
      )}
    </div>
  );
}

interface PlatformPreviewCardProps {
  mode: Exclude<PreviewMode, 'crop'>;
  imageUrl: string;
  imageSize: { width: number; height: number };
  zoom: number;
  offset: { x: number; y: number };
  addSignature: boolean;
  isDragging: boolean;
  trackTitle: string;
  artistName: string;
  storyBadge: string;
  onTrackTitleChange: (v: string) => void;
  onArtistNameChange: (v: string) => void;
  onStoryBadgeChange: (v: string) => void;
  compact?: boolean;
}

const STORY_BADGES = ['OUT NOW', 'NEW SINGLE', 'PRE-SAVE'];

export function PlatformPreviewCard({
  mode,
  imageUrl,
  imageSize,
  zoom,
  offset,
  addSignature,
  isDragging,
  trackTitle,
  artistName,
  storyBadge,
  onTrackTitleChange,
  onArtistNameChange,
  onStoryBadgeChange,
  compact = false,
}: PlatformPreviewCardProps) {
  const displayTitle = trackTitle.trim() || 'Untitled Track';
  const displayArtist = artistName.trim() || 'Artist Name';

  if (mode === 'spotify') {
    return (
      <div
        className={`flex flex-col rounded-[6px] bg-[#0c0c10] border border-white/[0.1] ${
          compact ? 'w-full max-w-[270px] p-3.5' : 'w-[248px] p-4'
        }`}
      >
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#1DB954]" />
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/45">
              Spotify
            </span>
          </div>
          <MoreHorizontal className="w-3.5 h-3.5 text-white/35" />
        </div>

        <CroppedArtworkDisplay
          imageUrl={imageUrl}
          imageSize={imageSize}
          zoom={zoom}
          offset={offset}
          addSignature={addSignature}
          isDragging={isDragging}
          className="w-full aspect-square rounded-[4px] border border-white/[0.08]"
        />

        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={trackTitle}
              onChange={(e) => onTrackTitleChange(e.target.value)}
              placeholder="Track title"
              aria-label="Track title"
              className="w-full bg-transparent text-[13px] font-semibold text-white placeholder:text-white/30 focus:outline-none border-b border-transparent focus:border-amber-400/50 truncate"
            />
            <input
              type="text"
              value={artistName}
              onChange={(e) => onArtistNameChange(e.target.value)}
              placeholder="Artist name"
              aria-label="Artist name"
              className="w-full bg-transparent text-[11px] text-white/50 placeholder:text-white/25 focus:outline-none border-b border-transparent focus:border-amber-400/50 truncate mt-0.5"
            />
          </div>
          <Heart className="w-4 h-4 text-[#1DB954] fill-[#1DB954] shrink-0 mt-1" />
        </div>

        {/* Minimal playback bar */}
        <div className="mt-3">
          <div className="w-full h-[2.5px] bg-white/15 overflow-hidden">
            <div className="w-[38%] h-full bg-white" />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[9px] text-white/30">
            <span>1:12</span>
            <span>3:08</span>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-center gap-5 text-white/70">
          <SkipBack className="w-3.5 h-3.5 fill-current" />
          <div className="w-7 h-7 rounded-full bg-white text-black flex items-center justify-center">
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          </div>
          <SkipForward className="w-3.5 h-3.5 fill-current" />
        </div>

        {/* Mini playlist thumbnail check */}
        {!compact && (
          <div className="mt-3.5 pt-2.5 border-t border-white/[0.07] flex items-center gap-2.5">
            <CroppedArtworkDisplay
              imageUrl={imageUrl}
              imageSize={imageSize}
              zoom={zoom}
              offset={offset}
              addSignature={addSignature}
              isDragging={isDragging}
              className="w-9 h-9 rounded-[3px] shrink-0 border border-white/10"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-medium text-white/85 truncate">{displayTitle}</div>
              <div className="font-mono text-[9px] text-white/35 truncate">
                48px Playlist Row Check
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'apple') {
    return (
      <div
        className={`flex flex-col rounded-[6px] bg-[#0d0d11] border border-white/[0.1] ${
          compact ? 'w-full max-w-[270px] p-3.5' : 'w-[248px] p-4'
        }`}
      >
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#FA2D48]" />
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/45">
              Apple Music
            </span>
          </div>
          <span className="font-mono text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded-[3px] bg-white/[0.06] text-white/45">
            Lossless
          </span>
        </div>

        <CroppedArtworkDisplay
          imageUrl={imageUrl}
          imageSize={imageSize}
          zoom={zoom}
          offset={offset}
          addSignature={addSignature}
          isDragging={isDragging}
          className="w-full aspect-square rounded-[6px] border border-white/[0.1]"
        />

        <div className="mt-3 text-center">
          <input
            type="text"
            value={trackTitle}
            onChange={(e) => onTrackTitleChange(e.target.value)}
            placeholder="Track title"
            aria-label="Track title"
            className="w-full bg-transparent text-center text-[13px] font-semibold text-white placeholder:text-white/30 focus:outline-none border-b border-transparent focus:border-amber-400/50 truncate"
          />
          <input
            type="text"
            value={artistName}
            onChange={(e) => onArtistNameChange(e.target.value)}
            placeholder="Artist name"
            aria-label="Artist name"
            className="w-full bg-transparent text-center text-[11px] font-medium text-[#FA2D48] placeholder:text-[#FA2D48]/50 focus:outline-none border-b border-transparent focus:border-amber-400/50 truncate mt-0.5"
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5">
          <div className="py-1.5 rounded-[4px] bg-[#FA2D48]/18 border border-[#FA2D48]/30 text-[#FA2D48] text-[10px] font-medium flex items-center justify-center gap-1">
            <Play className="w-2.5 h-2.5 fill-current" /> Play
          </div>
          <div className="py-1.5 rounded-[4px] bg-white/[0.06] text-white/65 text-[10px] font-medium text-center">
            Shuffle
          </div>
        </div>

        {!compact && (
          <div className="mt-3 pt-2.5 border-t border-white/[0.07] flex items-center justify-between text-[10px]">
            <span className="text-white/40 font-mono text-[9px]">1</span>
            <span className="text-white/80 truncate flex-1 mx-2">{displayTitle}</span>
            <span className="text-white/35 font-mono text-[9px]">3:08</span>
          </div>
        )}
      </div>
    );
  }

  // Story 9:16 live preview (exact visual parity with 1080x1920 Canvas exporter)
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={`relative aspect-[9/16] rounded-[6px] overflow-hidden border border-white/[0.15] bg-[#060609] flex flex-col items-center justify-between ${
          compact ? 'h-[310px] p-3.5' : 'h-[355px] p-4'
        }`}
      >
        {/* Blurred cover backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-35 saturate-125"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/30 to-black/90" />
        <div className="pointer-events-none absolute inset-2.5 border border-white/[0.12]" />

        {/* Badge */}
        <div className="relative z-10 mt-3 px-2 py-0.5 rounded-[3px] bg-white/[0.08] border border-amber-400/45 flex items-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-amber-400" />
          <span className="font-mono text-[8px] font-semibold tracking-[0.14em] text-white/90 uppercase">
            {storyBadge}
          </span>
        </div>

        {/* Artwork + Title/Artist */}
        <div className="relative z-10 w-full flex flex-col items-center px-1.5">
          <CroppedArtworkDisplay
            imageUrl={imageUrl}
            imageSize={imageSize}
            zoom={zoom}
            offset={offset}
            addSignature={addSignature}
            isDragging={isDragging}
            className="w-[84%] aspect-square rounded-[2px] border border-white/25 shadow-2xl"
          />
          <input
            type="text"
            value={trackTitle}
            onChange={(e) => onTrackTitleChange(e.target.value)}
            placeholder="Track title"
            aria-label="Story track title"
            className="mt-2.5 w-full bg-transparent text-center text-[12px] font-semibold text-white placeholder:text-white/30 focus:outline-none truncate"
          />
          <input
            type="text"
            value={artistName}
            onChange={(e) => onArtistNameChange(e.target.value)}
            placeholder="Artist name"
            aria-label="Story artist name"
            className="w-full bg-transparent text-center text-[10px] text-white/60 placeholder:text-white/30 focus:outline-none truncate"
          />
          <div className="mt-2 w-[62%] h-[2px] bg-white/15">
            <div className="w-[42%] h-full bg-amber-400" />
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 mb-2 font-mono text-[6.5px] tracking-[0.14em] text-white/40 uppercase">
          Spotify · Apple Music
        </div>
      </div>

      {/* Story badge selector */}
      <div className="flex items-center gap-1">
        {STORY_BADGES.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => onStoryBadgeChange(b)}
            className={`px-2 py-0.5 rounded-[3px] font-mono text-[9px] tracking-wider transition-colors cursor-pointer ${
              storyBadge === b
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                : 'bg-white/[0.04] text-white/40 border border-white/[0.08] hover:text-white/70'
            }`}
          >
            {b}
          </button>
        ))}
      </div>
    </div>
  );
}
