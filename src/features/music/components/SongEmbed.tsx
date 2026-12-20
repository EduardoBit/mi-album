import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, SquareArrowOutUpRight, Music, Loader2, X } from 'lucide-react';
import { getEmbedInfo, extractYouTubeId } from '@/features/music/utils/embed';
import type { Song } from '@/features/music/types/song.types';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

let youtubeAPILoadPromise: Promise<void> | null = null;
let youtubeAPILoaded = false;

function loadYouTubeAPI(): Promise<void> {
  if (youtubeAPILoaded && window.YT?.Player) {
    return Promise.resolve();
  }
  if (youtubeAPILoadPromise) {
    return youtubeAPILoadPromise;
  }

  youtubeAPILoadPromise = new Promise((resolve, reject) => {
    const win = window as any;
    if (win.YT?.Player) {
      youtubeAPILoaded = true;
      resolve();
      return;
    }

    const originalCallback = win.onYouTubeIframeAPIReady;
    let resolved = false;

    win.onYouTubeIframeAPIReady = () => {
      if (resolved) return;
      resolved = true;
      youtubeAPILoaded = true;
      if (originalCallback) originalCallback();
      resolve();
    };

    const timeout = setTimeout(() => {
      if (!resolved && win.YT?.Player) {
        resolved = true;
        youtubeAPILoaded = true;
        resolve();
      } else if (!resolved) {
        resolved = true;
        reject(new Error('YouTube API timeout'));
      }
    }, 8000);

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        reject(new Error('YouTube API script failed to load'));
      }
    };
    document.head.appendChild(script);
  });

  return youtubeAPILoadPromise;
}

function measureContainer(container: HTMLElement): { width: number; height: number } | null {
  const rect = container.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    return { width: rect.width, height: rect.height };
  }
  return null;
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(query).matches;
    }
    return false;
  });

  useEffect(() => {
    const media = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

export function SongEmbed({ song, open, onOpenChange }: { song: Song; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [playerReady, setPlayerReady] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<any>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const isMobile = useMediaQuery('(max-width: 767px)');

  const playing = open ?? internalOpen;
  const setPlaying = useCallback((v: boolean) => {
    setInternalOpen(v);
    onOpenChange?.(v);
  }, [onOpenChange]);

  const info = getEmbedInfo(song.external_url);
  let videoId: string | null = info.videoId;
  if (!videoId) {
    try {
      videoId = extractYouTubeId(new URL(song.external_url));
    } catch {
      videoId = null;
    }
  }

  const handleOpenModal = () => {
    setModalOpen(true);
    setPlaying(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setPlaying(false);
  };

  // ------------------------------------------------------------------
  // Desktop: inline YT.Player (composition unchanged)
  // ------------------------------------------------------------------
  useEffect(() => {
    if (isMobile) return;

    console.log('[SongEmbed] Effect triggered:', { playing, videoId, hasContainer: !!containerRef.current });

    if (!playing || !videoId || !containerRef.current) {
      console.log('[SongEmbed] Early return (no playing/videoId/container):', { playing, videoId, hasContainer: !!containerRef.current });
      if (playerRef.current?.destroy) {
        try { playerRef.current.destroy(); } catch {}
        playerRef.current = null;
        setPlayerReady(false);
        setPlayerError(null);
      }
      return;
    }

    let mounted = true;

    const initPlayer = async () => {
      try {
        await loadYouTubeAPI();
        console.log('[SongEmbed] YouTube API loaded');

        if (!mounted || !containerRef.current) return;

        const containerEl = containerRef.current;
        containerEl.innerHTML = '';

        let containerSize = measureContainer(containerEl);
        if (!containerSize) {
          console.log('[SongEmbed] Container not laid out yet, waiting for RAF...');
          await new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              containerSize = measureContainer(containerEl);
              if (!containerSize) {
                requestAnimationFrame(() => {
                  containerSize = measureContainer(containerEl);
                  resolve();
                });
              } else {
                resolve();
              }
            });
          });
        }

        if (!mounted || !containerRef.current || !containerSize) return;

        const { width, height } = containerSize;
        containerEl.style.width = `${width}px`;
        containerEl.style.height = `${height}px`;
        containerEl.style.minWidth = '0';
        containerEl.style.minHeight = '0';
        containerEl.style.aspectRatio = 'auto';

        console.log('[SongEmbed] Creating YT.Player with:', { videoId, width, height });

        playerRef.current = new (window as any).YT.Player(containerEl, {
          videoId,
          width,
          height,
          playerVars: {
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            fs: 1,
            enablejsapi: 1,
            widgetid: 1,
            iv_load_policy: 3,
          },
          events: {
            onReady: (event: any) => {
              console.log('[SongEmbed] onReady fired, player:', event.target);
              if (!mounted) return;
              setPlayerReady(true);
              setPlayerError(null);
              try {
                console.log('[SongEmbed] Calling setSize...');
                event.target.setSize(width, height);
                console.log('[SongEmbed] setSize called:', width, height);
                const trySetIframeStyle = (attempt = 0) => {
                  if (!mounted) return;
                  const iframe = containerEl.querySelector('iframe');
                  if (iframe) {
                    console.log('[SongEmbed] Found iframe, setting style...');
                    iframe.style.width = '100%';
                    iframe.style.height = '100%';
                    iframe.style.maxWidth = '100%';
                    iframe.style.maxHeight = '100%';
                  } else if (attempt < 10) {
                    console.log('[SongEmbed] No iframe found yet, retry', attempt + 1);
                    setTimeout(() => trySetIframeStyle(attempt + 1), 100);
                  } else {
                    console.log('[SongEmbed] Iframe not found after retries');
                  }
                };
                trySetIframeStyle();
              } catch (e) { console.log('[SongEmbed] setSize error:', e); }
              try {
                event.target.playVideo();
              } catch (e: any) {
                console.log('[SongEmbed] playVideo failed:', e);
              }
            },
            onStateChange: (event: any) => {
              console.log('[SongEmbed] onStateChange:', event.data);
              if (!mounted) return;
              const YT = (window as any).YT;
              if (event.data === YT?.PlayerState.ENDED) {
                setPlaying(false);
              } else if (event.data === YT?.PlayerState.ERROR) {
                setPlayerError('Error de reproducción');
              }
            },
            onError: (event: any) => {
              console.log('[SongEmbed] onError:', event.data);
              if (!mounted) return;
              const errorCodes: Record<number, string> = {
                2: 'Parámetros de video inválidos',
                5: 'El reproductor no soporta HTML5',
                100: 'Video no encontrado',
                101: 'Video no permite embedding',
                150: 'Video no permite embedding (restricción del propietario)',
              };
              setPlayerError(errorCodes[event.data] || `Error de YouTube (${event.data})`);
            },
          },
        });
      } catch (err: any) {
        console.log('[SongEmbed] loadYouTubeAPI error:', err);
        if (mounted) setPlayerError(`No se pudo cargar YouTube: ${err.message}`);
      }
    };

    initPlayer();

    return () => {
      mounted = false;
      if (playerRef.current?.destroy) {
        try { playerRef.current.destroy(); } catch {}
      }
      if (containerRef.current) {
        containerRef.current.style.aspectRatio = '16 / 9';
        containerRef.current.style.width = '';
        containerRef.current.style.height = '';
        containerRef.current.style.minWidth = '';
        containerRef.current.style.minHeight = '';
      }
      playerRef.current = null;
      setPlayerReady(false);
      setPlayerError(null);
    };
  }, [playing, videoId, setPlaying, isMobile]);

  // ------------------------------------------------------------------
  // Mobile: Escape key + body scroll lock
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!isMobile || !modalOpen) return;
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handleCloseModal(); };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isMobile, modalOpen, handleCloseModal]);

  // ------------------------------------------------------------------
  // Mobile: restore focus to trigger button on close
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!isMobile || modalOpen) return;
    const timer = setTimeout(() => {
      triggerRef.current?.focus();
    }, 150);
    return () => clearTimeout(timer);
  }, [isMobile, modalOpen]);

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  if (!info.embedUrl && !videoId) {
    return <FallbackPlayer song={song} error="URL no válida" />;
  }

  // Desktop: inline player UI
  if (!isMobile) {
    if (!playing) {
      return (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#B08D57]/60 px-3.5 py-2 text-[10px] tracking-[0.18em] uppercase text-[#2C2520] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            <Play className="w-3.5 h-3.5 text-[#B08D57]" aria-hidden="true" /> Escuchar aquí
          </button>
          <a
            href={song.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
          >
            Abrir en {info.label} <SquareArrowOutUpRight className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      );
    }

    return (
      <div className="w-full space-y-1.5 shrink-0">
        <div className="relative">
          <div
            ref={containerRef}
            className="w-full overflow-hidden rounded-xl bg-black"
            style={{ aspectRatio: '16 / 9' }}
          />
          {playerError ? (
            <FallbackPlayer song={song} error={playerError} className="absolute inset-0 w-full overflow-hidden rounded-xl flex items-center justify-center p-4" style={{ aspectRatio: '16 / 9' }} />
          ) : !playerReady && !playerError ? (
            <div className="absolute inset-0 w-full overflow-hidden rounded-xl flex flex-col items-center justify-center gap-3 text-white p-4" style={{ aspectRatio: '16 / 9' }}>
              <Loader2 className="w-8 h-8 text-[#B08D57] animate-spin" aria-hidden="true" />
              <p className="text-[11px] tracking-[0.18em] uppercase">Cargando reproductor…</p>
            </div>
          ) : null}
        </div>
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying(false)}
            className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
          >
            Cerrar reproductor
          </button>
          <a
            href={song.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
          >
            Abrir en {info.label} <SquareArrowOutUpRight className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    );
  }

  // Mobile: preview card + modal
  const thumbUrl = videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;

  return (
    <div className="w-full space-y-1.5 shrink-0">
      <div className="relative w-full rounded-xl bg-[#2C2520] overflow-hidden border border-[#B08D57]/30" style={{ aspectRatio: '16 / 9' }}>
        <img
          src={thumbUrl ?? song.cover_url ?? ''}
          alt={`${song.title} — ${song.artist}`}
          className="w-full h-full object-cover object-center"
          loading="eager"
          style={{ width: '100%', height: '100%', display: 'block' }}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            if (!song.cover_url || target.src.includes(song.cover_url)) return;
            target.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
            target.onerror = () => {
              target.src = song.cover_url ?? '';
            };
          }}
        />
        <button
          ref={triggerRef}
          type="button"
          onClick={handleOpenModal}
          className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 hover:bg-black/60 transition-colors focus:outline-none"
          aria-label="Reproducir video"
          style={{ zIndex: 10 }}
        >
          <div className="relative pl-1">
            <Play className="w-14 h-14 text-[#FAF8F5]" aria-hidden="true" />
          </div>
        </button>
        <div className="absolute bottom-0 left-0 right-0 z-10 p-4 bg-gradient-to-t from-[#2C2520]/95 to-transparent" style={{ zIndex: 10 }}>
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#FAF8F5] font-medium">Reproducir video</p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <a
          href={song.external_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] hover:text-[#2C2520] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
        >
          Abrir en {info.label} <SquareArrowOutUpRight className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>

      {/* Mobile playback modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reproducir video"
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 sm:p-6 outline-none"
          tabIndex={-1}
        >
          <button
            type="button"
            onClick={handleCloseModal}
            className="absolute top-4 right-4 rounded-full bg-white/15 hover:bg-white/25 text-white p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] transition-colors"
            aria-label="Cerrar reproductor"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="relative w-full max-w-md shrink-0">
            <div
              ref={containerRef}
              className="w-full bg-black overflow-hidden rounded-xl"
              style={{
                position: 'relative',
                width: '100%',
              }}
            >
              {videoId && (
                <div style={{ paddingBottom: '56.25%', position: 'relative' }}>
                  <iframe
                    ref={iframeRef}
                    src={`https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1&fs=1&enablejsapi=1&iv_load_policy=3&origin=${encodeURIComponent(window.location.origin)}`}
                    title={song.title}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      display: 'block',
                    }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              )}
            </div>
            {playerError && !playerReady && (
              <FallbackPlayer
                song={song}
                error={playerError}
                className="absolute inset-0 z-10 flex flex-col items-center justify-center p-4 text-white bg-black/90"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FallbackPlayer({ song, error, className = '', style }: { song: Song; error?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-center text-white ${className}`} style={style}>
      {song.cover_url ? (
        <img
          src={song.cover_url}
          alt={`${song.title} — ${song.artist}`}
          className="w-[120px] h-[120px] max-w-[80%] rounded-lg object-cover shadow-lg"
          loading="lazy"
        />
      ) : (
        <div className="w-[120px] h-[120px] max-w-[80%] rounded-lg bg-gradient-to-br from-[#B08D57] to-[#8A7C70] flex items-center justify-center">
          <Music className="w-20 h-20 text-white/80" aria-hidden="true" />
        </div>
      )}
      <div className="space-y-1 max-w-[280px]">
        <h4 className="font-display text-base font-semibold leading-tight">{song.title}</h4>
        <p className="text-sm text-[#D8CFC0]">{song.artist}</p>
      </div>
      <a
        href={song.external_url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 mt-2 rounded-full border border-[#B08D57]/60 px-4 py-2 text-[10px] tracking-[0.18em] uppercase text-[#FAF8F5] hover:bg-[#B08D57]/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
      >
        <SquareArrowOutUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        Abrir en YouTube
      </a>
      <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
        {error || 'El video no se puede reproducir aquí'}
      </p>
    </div>
  );
}
