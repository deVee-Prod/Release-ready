'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Grid3X3,
  Loader2,
  RotateCw,
  RefreshCw,
  Stamp,
  Check,
  ImagePlus,
} from 'lucide-react';
import { UnicornFrame } from './components/UnicornFrame';
import {
  CroppedArtworkDisplay,
  PlatformPreviewCard,
  type PreviewMode,
} from './components/PlatformPreviews';
import {
  exportMasterArtwork,
  exportStoryCard,
  slugifyFilename,
} from './lib/canvas-export';

async function rotateImageBlobUrl(sourceUrl: string): Promise<{
  url: string;
  width: number;
  height: number;
}> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = (e) => reject(e);
    img.src = sourceUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalHeight || img.height;
  canvas.height = img.naturalWidth || img.width;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Rotate failed'))),
      'image/png'
    );
  });

  return {
    url: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
  };
}

export default function ReleaseReadyApp() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Crop & visual states
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0.5, y: 0.5 });
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [addSignature, setAddSignature] = useState(false);
  const [exportFormat, setExportFormat] = useState<'jpg' | 'png'>('jpg');

  // Platform preview & story states
  const [desktopMode, setDesktopMode] = useState<PreviewMode>('spotify');
  const [mobileMode, setMobileMode] = useState<PreviewMode>('crop');
  const [trackTitle, setTrackTitle] = useState('');
  const [artistName, setArtistName] = useState('deVee');
  const [storyBadge, setStoryBadge] = useState('OUT NOW');

  // Export feedback
  const [exportingType, setExportingType] = useState<'master' | 'story' | null>(null);
  const [exportedType, setExportedType] = useState<'master' | 'story' | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cropBoxRef = useRef<HTMLDivElement>(null);
  const mobileCropBoxRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const startOffset = useRef({ x: 0.5, y: 0.5 });
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const trackObjectUrl = (url: string) => {
    objectUrlsRef.current.push(url);
    return url;
  };

  const processFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    setIsLoadingFile(true);
    try {
      let finalUrl = '';
      const lower = file.name.toLowerCase();
      if (
        lower.endsWith('.heic') ||
        lower.endsWith('.heif') ||
        file.type === 'image/heic' ||
        file.type === 'image/heif'
      ) {
        const { heicTo } = await import('heic-to');
        const converted = await heicTo({
          blob: file,
          type: 'image/jpeg',
          quality: 0.94,
        });
        const blob = Array.isArray(converted) ? converted[0] : converted;
        finalUrl = trackObjectUrl(URL.createObjectURL(blob));
      } else {
        finalUrl = trackObjectUrl(URL.createObjectURL(file));
      }

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not read image file'));
        img.src = finalUrl;
      });

      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setFileName(file.name);
      setTrackTitle(baseTitle || 'Untitled Track');
      setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
      setImageUrl(finalUrl);
      setZoom(1);
      setOffset({ x: 0.5, y: 0.5 });
      setDesktopMode('spotify');
      setMobileMode('crop');
    } catch (err) {
      console.error(err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not load this image. Try JPG, PNG, WebP, or HEIC.'
      );
    } finally {
      setIsLoadingFile(false);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleRotate = async () => {
    if (!imageUrl) return;
    setIsLoadingFile(true);
    try {
      const rotated = await rotateImageBlobUrl(imageUrl);
      trackObjectUrl(rotated.url);
      setImageUrl(rotated.url);
      setImageSize({ width: rotated.width, height: rotated.height });
      setOffset({ x: 0.5, y: 0.5 });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handleReset = () => {
    setImageUrl(null);
    setImageSize(null);
    setFileName('');
    setZoom(1);
    setOffset({ x: 0.5, y: 0.5 });
    setAddSignature(false);
    setErrorMsg(null);
  };

  const startDrag = (clientX: number, clientY: number) => {
    setIsDraggingCrop(true);
    startPos.current = { x: clientX, y: clientY };
    startOffset.current = { ...offset };
  };

  const onDrag = (
    clientX: number,
    clientY: number,
    box: HTMLDivElement | null
  ) => {
    if (!isDraggingCrop || !box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const deltaX = (clientX - startPos.current.x) / rect.width;
    const deltaY = (clientY - startPos.current.y) / rect.height;
    setOffset({
      x: Math.min(Math.max(startOffset.current.x - deltaX, 0), 1),
      y: Math.min(Math.max(startOffset.current.y - deltaY, 0), 1),
    });
  };

  const handleWheelZoom = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.0015;
    setZoom((z) => Math.min(3, Math.max(0.5, Number((z + delta).toFixed(2)))));
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleExportMaster = async () => {
    if (!imageUrl || exportingType) return;
    setExportingType('master');
    try {
      const blob = await exportMasterArtwork(
        {
          sourceUrl: imageUrl,
          zoom,
          offset,
          rotation: 0,
          addSignature,
        },
        exportFormat
      );
      const slug = slugifyFilename(trackTitle || fileName, 'release_ready');
      triggerDownload(blob, `${slug}_3000x3000.${exportFormat}`);
      setExportedType('master');
      setTimeout(() => setExportedType(null), 2200);
    } catch (err) {
      console.error(err);
      setErrorMsg('Export failed. Please try again.');
    } finally {
      setExportingType(null);
    }
  };

  const handleExportStory = async () => {
    if (!imageUrl || exportingType) return;
    setExportingType('story');
    try {
      const blob = await exportStoryCard(
        {
          sourceUrl: imageUrl,
          zoom,
          offset,
          rotation: 0,
          addSignature,
          trackTitle: trackTitle || 'Untitled Track',
          artistName: artistName || 'Artist Name',
          badgeText: storyBadge,
        },
        'png'
      );
      const slug = slugifyFilename(trackTitle || fileName, 'release_ready');
      triggerDownload(blob, `${slug}_story_9x16.png`);
      setExportedType('story');
      setTimeout(() => setExportedType(null), 2200);
    } catch (err) {
      console.error(err);
      setErrorMsg('Story export failed. Please try again.');
    } finally {
      setExportingType(null);
    }
  };

  // Source resolution diagnostics
  const minSrcSide = imageSize ? Math.min(imageSize.width, imageSize.height) : 0;
  const effectivePx = imageSize ? Math.round(minSrcSide / Math.max(zoom, 1)) : 0;
  const qualityStatus =
    !imageSize
      ? null
      : effectivePx >= 3000
      ? { label: 'Native 3000px HQ', tone: 'text-emerald-400/85' }
      : effectivePx >= 1400
      ? { label: `Upscaled from ${imageSize.width}×${imageSize.height}`, tone: 'text-white/40' }
      : { label: `Low source (${imageSize.width}×${imageSize.height})`, tone: 'text-amber-400/90' };

  const isActive = Boolean(imageUrl && imageSize);

  return (
    <div
      className="relative z-10 min-h-[100dvh] bg-[#000000] text-[#f4f4f6] flex flex-col"
      dir="ltr"
    >
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileChange}
        accept="image/*,.heic,.heif"
        className="hidden"
        aria-label="Upload cover artwork"
      />

      {/* Full-viewport studio frame sitting cleanly beneath the untouched 72px ToolHeader */}
      <section
        aria-label="Release Ready Cover Art Studio"
        className="h-[100dvh] min-h-[600px] w-full flex flex-col pt-[72px] px-3 pb-3 sm:px-5 sm:pb-5"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDraggingFile(false);
            }
          }}
          onDrop={handleDrop}
          className="relative flex-1 w-full rounded-[6px] bg-[#040407] overflow-hidden flex flex-col"
        >
          {/* Animated Gold/Amber Unicorn.studio ASCII Perimeter + Sweeping Light Ribbon */}
          <UnicornFrame
            mode={isActive ? 'editor' : 'hero'}
            isDraggingFile={isDraggingFile}
          />

          {/* ─────────────── UPLOAD STATE ─────────────── */}
          {!isActive ? (
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 sm:px-10">
              {/* Quiet Flat Micro-Badge */}
              <div className="px-2.5 py-1 rounded-[4px] bg-[#040407]/80 border border-white/[0.11] text-[10px] sm:text-[11px] text-white/60 tracking-wide mb-5">
                <span className="text-amber-400 mr-1.5">•</span>
                <span className="hidden sm:inline">3000 × 3000 · Spotify, Apple Music &amp; DistroKid</span>
                <span className="sm:hidden">3000 × 3000 · Spotify &amp; Apple Spec</span>
              </div>

              {/* Mixed Neo-Grotesque + Editorial Serif Headline */}
              <h1 className="text-[32px] sm:text-[52px] md:text-[58px] font-medium tracking-[-0.035em] leading-[1.05] text-white max-w-[680px]">
                <span className="hidden sm:inline">
                  Release-Ready Cover Art
                  <br />
                  in One{' '}
                  <span className="font-editorial font-normal text-[58px] md:text-[66px] tracking-normal text-amber-50">
                    Drop
                  </span>
                </span>
                <span className="sm:hidden">
                  Cover Art in
                  <br />
                  One{' '}
                  <span className="font-editorial font-normal text-[38px] tracking-normal text-amber-50">
                    Drop
                  </span>
                </span>
              </h1>

              {/* Single-line architectural subtitle */}
              <p className="mt-3.5 text-[12px] sm:text-[14px] text-white/45 max-w-[440px] leading-relaxed">
                Crop to 3000×3000 sRGB, preview live on Spotify &amp; Apple Music,
                and export a 9:16 story — instant in browser.
              </p>

              {/* Flat Sharp 5px Primary CTA — ZERO glow, ZERO rounded-full */}
              <button
                type="button"
                disabled={isLoadingFile}
                onClick={() => fileInputRef.current?.click()}
                className="mt-7 px-6 py-2.5 rounded-[5px] bg-[#f59e0b] hover:bg-[#fbbf24] active:bg-[#d97706] text-black text-[13px] font-semibold tracking-[-0.01em] transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2"
              >
                {isLoadingFile ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Preparing image…
                  </>
                ) : (
                  'Upload artwork'
                )}
              </button>

              <p className="mt-4 font-mono text-[10px] tracking-[0.14em] uppercase text-white/30">
                {isDraggingFile
                  ? 'Drop image to open studio'
                  : 'JPG · PNG · WEBP · HEIC — or drop anywhere'}
              </p>

              {errorMsg && (
                <div className="mt-4 px-3 py-1.5 rounded-[4px] bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
                  {errorMsg}
                </div>
              )}
            </div>
          ) : (
            /* ─────────────── ACTIVE EDITOR STATE ─────────────── */
            <>
              {/* DESKTOP ACTIVE EDITOR */}
              <div className="relative z-10 hidden md:flex flex-col flex-1 justify-between px-12 py-9 min-h-0">
                {/* Clean Top Workspace Strip inside the Gold Frame */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2 py-0.5 rounded-[3px] bg-white/[0.05] border border-white/[0.09] font-mono text-[10px] text-white/70 truncate max-w-[220px]">
                      {fileName}
                    </span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-[11px] text-white/60 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <ImagePlus className="w-3 h-3" /> Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-2 py-1 rounded-[4px] text-[11px] text-white/35 hover:text-white/75 transition-colors cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRotate}
                      disabled={isLoadingFile}
                      title="Rotate 90°"
                      className="px-2.5 py-1.5 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-[11px] text-white/65 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      Rotate
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGrid((g) => !g)}
                      title="Toggle rule-of-thirds grid"
                      className={`px-2.5 py-1.5 rounded-[4px] border text-[11px] transition-colors cursor-pointer flex items-center gap-1.5 ${
                        showGrid
                          ? 'bg-white/[0.1] border-white/20 text-white'
                          : 'bg-white/[0.04] border-white/[0.09] text-white/50 hover:text-white'
                      }`}
                    >
                      <Grid3X3 className="w-3.5 h-3.5" />
                      Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddSignature((s) => !s)}
                      title="Stamp deVee signature in bottom-right corner"
                      className={`px-2.5 py-1.5 rounded-[4px] border text-[11px] transition-colors cursor-pointer flex items-center gap-1.5 ${
                        addSignature
                          ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                          : 'bg-white/[0.04] border-white/[0.09] text-white/50 hover:text-white'
                      }`}
                    >
                      <Stamp className="w-3.5 h-3.5" />
                      deVee Sign
                    </button>

                    <div className="w-px h-5 bg-white/10 mx-1" />

                    {desktopMode === 'story' && (
                      <button
                        type="button"
                        disabled={exportingType !== null}
                        onClick={handleExportMaster}
                        className="px-3.5 py-1.5 rounded-[5px] bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.12] text-white text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {exportingType === 'master' ? 'Exporting…' : `3000px ${exportFormat.toUpperCase()}`}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={exportingType !== null}
                      onClick={
                        desktopMode === 'story' ? handleExportStory : handleExportMaster
                      }
                      className="px-4 py-1.5 rounded-[5px] bg-[#f59e0b] hover:bg-[#fbbf24] active:bg-[#d97706] text-black text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
                    >
                      {exportingType ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Rendering…
                        </>
                      ) : exportedType ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Saved
                        </>
                      ) : desktopMode === 'story' ? (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          Export Story 9:16
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          Export 3000px
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Center Stage: Interactive Cropper + Live Platform Preview */}
                <div className="flex-1 flex items-center justify-center gap-10 lg:gap-14 min-h-0 py-4">
                  {/* Interactive 3000x3000 Cropper */}
                  <div className="flex flex-col items-center">
                    <div
                      ref={cropBoxRef}
                      onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
                      onMouseMove={(e) => onDrag(e.clientX, e.clientY, cropBoxRef.current)}
                      onMouseUp={() => setIsDraggingCrop(false)}
                      onMouseLeave={() => setIsDraggingCrop(false)}
                      onWheel={handleWheelZoom}
                      className={`relative aspect-square rounded-[4px] overflow-hidden border border-white/20 bg-black cursor-grab active:cursor-grabbing select-none ${
                        desktopMode === 'crop'
                          ? 'w-[min(420px,52vh)]'
                          : 'w-[min(340px,46vh)]'
                      }`}
                    >
                      <CroppedArtworkDisplay
                        imageUrl={imageUrl!}
                        imageSize={imageSize!}
                        zoom={zoom}
                        offset={offset}
                        addSignature={addSignature}
                        isDragging={isDraggingCrop}
                        className="w-full h-full"
                      />

                      {/* Crisp Rule of Thirds Grid */}
                      {(showGrid || isDraggingCrop) && (
                        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30">
                          <div className="border-r border-b border-white/50" />
                          <div className="border-r border-b border-white/50" />
                          <div className="border-b border-white/50" />
                          <div className="border-r border-b border-white/50" />
                          <div className="border-r border-b border-white/50" />
                          <div className="border-b border-white/50" />
                          <div className="border-r border-white/50" />
                          <div className="border-r border-white/50" />
                          <div />
                        </div>
                      )}

                      {isLoadingFile && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
                        </div>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center gap-2 font-mono text-[10px] tracking-wide">
                      <span className="text-white/50">3000 × 3000 · sRGB</span>
                      {qualityStatus && (
                        <>
                          <span className="text-white/20">·</span>
                          <span className={qualityStatus.tone}>{qualityStatus.label}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Side-by-side Live Streaming / Story Mockup */}
                  {desktopMode !== 'crop' && (
                    <PlatformPreviewCard
                      mode={desktopMode}
                      imageUrl={imageUrl!}
                      imageSize={imageSize!}
                      zoom={zoom}
                      offset={offset}
                      addSignature={addSignature}
                      isDragging={isDraggingCrop}
                      trackTitle={trackTitle}
                      artistName={artistName}
                      storyBadge={storyBadge}
                      onTrackTitleChange={setTrackTitle}
                      onArtistNameChange={setArtistName}
                      onStoryBadgeChange={setStoryBadge}
                    />
                  )}
                </div>

                {/* Razor-Clean Flat Bottom Toolbar (ray.so style, sharp 6px corners, zero neon) */}
                <div className="mx-auto flex items-center gap-4 px-3.5 py-2 rounded-[6px] bg-[#0b0b0f]/95 border border-white/[0.11] text-[11px]">
                  <div className="flex items-center gap-1" role="tablist" aria-label="Preview mode">
                    {(
                      [
                        ['crop', 'Crop'],
                        ['spotify', 'Spotify'],
                        ['apple', 'Apple'],
                        ['story', 'Story 9:16'],
                      ] as [PreviewMode, string][]
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={desktopMode === key}
                        onClick={() => setDesktopMode(key)}
                        className={`px-2.5 py-1 rounded-[4px] font-medium transition-colors cursor-pointer ${
                          desktopMode === key
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                            : 'text-white/45 hover:text-white border border-transparent'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="w-px h-4 bg-white/10" />

                  <div className="flex items-center gap-2.5 text-[10px] text-white/45">
                    <span>Zoom</span>
                    <input
                      type="range"
                      min="0.5"
                      max="3"
                      step="0.01"
                      value={zoom}
                      onChange={(e) => setZoom(parseFloat(e.target.value))}
                      aria-label="Zoom level"
                      className="rr-slider w-24 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(1);
                        setOffset({ x: 0.5, y: 0.5 });
                      }}
                      title="Reset zoom and position"
                      className="font-mono text-[10px] text-white/75 hover:text-amber-300 min-w-[32px] text-right cursor-pointer"
                    >
                      {zoom.toFixed(1)}×
                    </button>
                  </div>

                  <div className="w-px h-4 bg-white/10" />

                  <div className="flex items-center gap-1 text-[10px] font-mono">
                    {(['jpg', 'png'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setExportFormat(fmt)}
                        className={`px-2 py-0.5 rounded-[3px] uppercase transition-colors cursor-pointer ${
                          exportFormat === fmt
                            ? 'bg-white/[0.12] text-white'
                            : 'text-white/40 hover:text-white/75'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* MOBILE ACTIVE EDITOR (< 768px) */}
              <div className="relative z-10 flex md:hidden flex-col flex-1 justify-between px-5 py-6 min-h-0 gap-2.5">
                {/* Mobile Top Micro Utility Bar */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2 py-1 rounded-[4px] bg-[#0b0b0f]/90 border border-white/[0.12] text-[10px] text-white/80 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> New
                  </button>
                  <span className="px-2 py-0.5 rounded-[3px] bg-[#040407]/85 font-mono text-[9px] text-white/55 truncate">
                    3000 × 3000 · {exportFormat.toUpperCase()}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRotate}
                      aria-label="Rotate 90 degrees"
                      className="p-1.5 rounded-[4px] bg-[#0b0b0f]/90 border border-white/[0.12] text-white/80"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddSignature((s) => !s)}
                      aria-label="Toggle deVee signature"
                      className={`p-1.5 rounded-[4px] border ${
                        addSignature
                          ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                          : 'bg-[#0b0b0f]/90 border-white/[0.12] text-white/65'
                      }`}
                    >
                      <Stamp className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Mobile Visual Stage */}
                <div className="flex-1 flex flex-col items-center justify-center min-h-0">
                  {mobileMode === 'crop' ? (
                    <div className="w-full flex flex-col items-center">
                      <div
                        ref={mobileCropBoxRef}
                        onTouchStart={(e) =>
                          startDrag(e.touches[0].clientX, e.touches[0].clientY)
                        }
                        onTouchMove={(e) => {
                          e.stopPropagation();
                          onDrag(
                            e.touches[0].clientX,
                            e.touches[0].clientY,
                            mobileCropBoxRef.current
                          );
                        }}
                        onTouchEnd={() => setIsDraggingCrop(false)}
                        onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
                        onMouseMove={(e) =>
                          onDrag(e.clientX, e.clientY, mobileCropBoxRef.current)
                        }
                        onMouseUp={() => setIsDraggingCrop(false)}
                        className="relative w-full max-w-[290px] aspect-square rounded-[4px] overflow-hidden border border-white/20 bg-black touch-none select-none"
                      >
                        <CroppedArtworkDisplay
                          imageUrl={imageUrl!}
                          imageSize={imageSize!}
                          zoom={zoom}
                          offset={offset}
                          addSignature={addSignature}
                          isDragging={isDraggingCrop}
                          className="w-full h-full"
                        />
                        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-25">
                          <div className="border-r border-b border-white/50" />
                          <div className="border-r border-b border-white/50" />
                          <div className="border-b border-white/50" />
                          <div className="border-r border-b border-white/50" />
                          <div className="border-r border-b border-white/50" />
                          <div className="border-b border-white/50" />
                          <div className="border-r border-white/50" />
                          <div className="border-r border-white/50" />
                          <div />
                        </div>
                      </div>
                      {qualityStatus && (
                        <span
                          className={`mt-2 font-mono text-[9px] ${qualityStatus.tone}`}
                        >
                          {qualityStatus.label} · Drag to reposition
                        </span>
                      )}
                    </div>
                  ) : (
                    <PlatformPreviewCard
                      mode={mobileMode}
                      imageUrl={imageUrl!}
                      imageSize={imageSize!}
                      zoom={zoom}
                      offset={offset}
                      addSignature={addSignature}
                      isDragging={isDraggingCrop}
                      trackTitle={trackTitle}
                      artistName={artistName}
                      storyBadge={storyBadge}
                      onTrackTitleChange={setTrackTitle}
                      onArtistNameChange={setArtistName}
                      onStoryBadgeChange={setStoryBadge}
                      compact
                    />
                  )}
                </div>

                {/* Mobile Sharp Flat Bottom Control Dock */}
                <div className="rounded-[6px] bg-[#0b0b0f]/95 border border-white/[0.11] p-2.5 space-y-2.5">
                  <div className="grid grid-cols-4 gap-1 text-[10px] text-center">
                    {(
                      [
                        ['crop', 'Crop'],
                        ['spotify', 'Spotify'],
                        ['apple', 'Apple'],
                        ['story', 'Story'],
                      ] as [PreviewMode, string][]
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setMobileMode(key)}
                        className={`py-1.5 rounded-[4px] font-medium transition-colors ${
                          mobileMode === key
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                            : 'text-white/45 border border-transparent'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {mobileMode === 'crop' ? (
                    <div className="flex items-center gap-2.5 px-0.5">
                      <span className="font-mono text-[10px] text-white/45">Zoom</span>
                      <input
                        type="range"
                        min="0.5"
                        max="3"
                        step="0.01"
                        value={zoom}
                        onChange={(e) => setZoom(parseFloat(e.target.value))}
                        aria-label="Zoom level"
                        className="rr-slider flex-1"
                      />
                      <span className="font-mono text-[10px] text-white/70 w-8 text-right">
                        {zoom.toFixed(1)}×
                      </span>
                      <div className="flex items-center gap-0.5 font-mono text-[9px]">
                        {(['jpg', 'png'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setExportFormat(fmt)}
                            className={`px-1.5 py-0.5 rounded-[3px] uppercase ${
                              exportFormat === fmt
                                ? 'bg-white/[0.14] text-white'
                                : 'text-white/40'
                            }`}
                          >
                            {fmt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={trackTitle}
                        onChange={(e) => setTrackTitle(e.target.value)}
                        placeholder="Track title"
                        aria-label="Track title"
                        className="px-2 py-1.5 rounded-[4px] bg-white/[0.04] border border-white/[0.1] text-[11px] text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400/50"
                      />
                      <input
                        type="text"
                        value={artistName}
                        onChange={(e) => setArtistName(e.target.value)}
                        placeholder="Artist name"
                        aria-label="Artist name"
                        className="px-2 py-1.5 rounded-[4px] bg-white/[0.04] border border-white/[0.1] text-[11px] text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400/50"
                      />
                    </div>
                  )}

                  {mobileMode === 'story' ? (
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={exportingType !== null}
                        onClick={handleExportMaster}
                        className="py-2 rounded-[5px] bg-white/[0.08] border border-white/[0.12] text-white text-[11px] font-medium"
                      >
                        3000px
                      </button>
                      <button
                        type="button"
                        disabled={exportingType !== null}
                        onClick={handleExportStory}
                        className="col-span-2 py-2 rounded-[5px] bg-[#f59e0b] active:bg-[#d97706] text-black text-[12px] font-semibold flex items-center justify-center gap-1.5"
                      >
                        {exportingType === 'story' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        Export Story 9:16
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={exportingType !== null}
                      onClick={handleExportMaster}
                      className="w-full py-2.5 rounded-[5px] bg-[#f59e0b] active:bg-[#d97706] text-black text-[12px] font-semibold flex items-center justify-center gap-1.5"
                    >
                      {exportingType === 'master' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Rendering 3000×3000…
                        </>
                      ) : exportedType === 'master' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Saved 3000×3000
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          Export 3000px {exportFormat.toUpperCase()}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Discreet Below-the-Fold Specs & SEO Reference (zero clutter in the studio viewport) */}
      <footer className="w-full bg-[#000000] border-t border-white/[0.07] px-6 py-14 sm:px-10">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-[6px] bg-[#060609] border border-white/[0.08]">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-400/90 mb-2">
                01 · Exact Distribution Spec
              </div>
              <h2 className="text-[15px] font-medium text-white mb-1.5">
                3000 × 3000 px sRGB Master
              </h2>
              <p className="text-[12px] text-white/45 leading-relaxed">
                Formatted to the exact square specification required by Spotify, Apple Music,
                DistroKid, TuneCore, CD Baby, and Amuse — zero distortion, crisp JPG or PNG.
              </p>
            </div>
            <div className="p-5 rounded-[6px] bg-[#060609] border border-white/[0.08]">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-400/90 mb-2">
                02 · Streaming &amp; Story Previews
              </div>
              <h2 className="text-[15px] font-medium text-white mb-1.5">
                Spotify, Apple Music &amp; 9:16 Story
              </h2>
              <p className="text-[12px] text-white/45 leading-relaxed">
                Check how your cover reads inside Spotify Now Playing, 48px playlist rows, and
                Apple Music before uploading — then export a matching 1080×1920 Out Now story card.
              </p>
            </div>
            <div className="p-5 rounded-[6px] bg-[#060609] border border-white/[0.08]">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-400/90 mb-2">
                03 · Private &amp; Instant
              </div>
              <h2 className="text-[15px] font-medium text-white mb-1.5">
                100% Client-Side + iPhone HEIC
              </h2>
              <p className="text-[12px] text-white/45 leading-relaxed">
                Your unreleased artwork never leaves your device. Supports JPG, PNG, WebP, and
                direct iPhone HEIC photos with zero watermarks and no account required.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/35">
            <span>Release Ready — Free Artist Cover Art Utility by deVee Studio</span>
            <a
              href="https://www.devee-music.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/50 hover:text-amber-400 transition-colors"
            >
              More Free Tools at devee-music.com →
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
