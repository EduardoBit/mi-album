import { useEffect, useRef, useState } from 'react';

export function YoutubeDiagnosticPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerApiRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<any>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const log = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${msg}`]);
    console.log(`[YoutubeDiagnostic] ${msg}`);
  };

  const measure = (label: string = '') => {
    if (!containerRef.current || !iframeRef.current) return;

    const container = containerRef.current;
    const iframe = iframeRef.current;

    const containerRect = container.getBoundingClientRect();
    const iframeRect = iframe.getBoundingClientRect();
    const containerStyle = getComputedStyle(container);
    const iframeStyle = getComputedStyle(iframe);

    log(`=== DIMENSIONES ${label} ===`);
    log(`Contenedor: ${containerRect.width.toFixed(1)} x ${containerRect.height.toFixed(1)}`);
    log(`Iframe: ${iframeRect.width.toFixed(1)} x ${iframeRect.height.toFixed(1)}`);
    log(`Iframe clientWidth/Height: ${iframe.clientWidth} x ${iframe.clientHeight}`);
    log(`Iframe scrollWidth/Height: ${iframe.scrollWidth} x ${iframe.scrollHeight}`);
    log(`Contenedor clientWidth/Height: ${container.clientWidth} x ${container.clientHeight}`);

    log('=== ESTILOS CONTENEDOR ===');
    log(`width: ${containerStyle.width}, height: ${containerStyle.height}`);
    log(`aspect-ratio: ${containerStyle.aspectRatio}`);
    log(`overflow: ${containerStyle.overflow}`);
    log(`position: ${containerStyle.position}`);
    log(`display: ${containerStyle.display}`);
    log(`transform: ${containerStyle.transform}`);
    log(`zoom: ${containerStyle.zoom}`);

    log('=== ESTILOS IFRAME ===');
    log(`width: ${iframeStyle.width}, height: ${iframeStyle.height}`);
    log(`max-width: ${iframeStyle.maxWidth}, max-height: ${iframeStyle.maxHeight}`);
    log(`min-width: ${iframeStyle.minWidth}, min-height: ${iframeStyle.minHeight}`);
    log(`position: ${iframeStyle.position}`);
    log(`top: ${iframeStyle.top}, left: ${iframeStyle.left}, right: ${iframeStyle.right}, bottom: ${iframeStyle.bottom}`);
    log(`display: ${iframeStyle.display}`);
    log(`border: ${iframeStyle.border}`);
    log(`transform: ${iframeStyle.transform}`);
    log(`zoom: ${iframeStyle.zoom}`);

    log('=== PADRES ===');
    let parent = container.parentElement;
    let depth = 0;
    while (parent && depth < 5) {
      const pRect = parent.getBoundingClientRect();
      const pStyle = getComputedStyle(parent);
      log(`Padre ${depth}: ${pRect.width.toFixed(1)}x${pRect.height.toFixed(1)} | overflow: ${pStyle.overflow} | transform: ${pStyle.transform} | display: ${pStyle.display} | class: ${parent.className?.slice(0, 80)}`);
      parent = parent.parentElement;
      depth++;
    }
  };

  const measurePlayerApi = (label: string = '') => {
    if (!playerApiRef.current) return;
    const container = playerApiRef.current;
    const containerRect = container.getBoundingClientRect();
    const containerStyle = getComputedStyle(container);
    
    log(`=== PLAYER API DIMENSIONES ${label} ===`);
    log(`Contenedor: ${containerRect.width.toFixed(1)} x ${containerRect.height.toFixed(1)}`);
    log(`clientWidth/Height: ${container.clientWidth} x ${container.clientHeight}`);
    log(`width: ${containerStyle.width}, height: ${containerStyle.height}`);
    log(`aspect-ratio: ${containerStyle.aspectRatio}`);
    log(`overflow: ${containerStyle.overflow}`);
    log(`position: ${containerStyle.position}`);
    log(`display: ${containerStyle.display}`);
    log(`transform: ${containerStyle.transform}`);
    
    // Check if there's an iframe inside
    const innerIframe = container.querySelector('iframe');
    if (innerIframe) {
      const innerRect = innerIframe.getBoundingClientRect();
      const innerStyle = getComputedStyle(innerIframe);
      log(`Iframe interno: ${innerRect.width.toFixed(1)} x ${innerRect.height.toFixed(1)}`);
      log(`Iframe style: width=${innerStyle.width}, height=${innerStyle.height}, display=${innerStyle.display}, position=${innerStyle.position}`);
    } else {
      log('No hay iframe interno en el contenedor Player API');
    }
  };

  const loadYouTubeAPI = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      const win = window as any;
      if (win.YT?.Player) {
        resolve();
        return;
      }
      const originalCallback = win.onYouTubeIframeAPIReady;
      let resolved = false;
      win.onYouTubeIframeAPIReady = () => {
        if (resolved) return;
        resolved = true;
        if (originalCallback) originalCallback();
        resolve();
      };
      const timeout = setTimeout(() => {
        if (!resolved && win.YT?.Player) {
          resolved = true;
          resolve();
        } else if (!resolved) {
          resolved = true;
          reject(new Error('YouTube API timeout'));
        }
      }, 5000);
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
  };

  const testVideo = async (videoId: string, label: string) => {
    log(`\n--- PROBANDO IFRAME: ${label} (${videoId}) ---`);
    const url = `https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1&fs=1`;
    log(`URL: ${url}`);

    if (iframeRef.current) {
      iframeRef.current.src = url;
      await new Promise<void>((resolve) => {
        const onLoad = () => {
          iframeRef.current?.removeEventListener('load', onLoad);
          setTimeout(() => {
            measure(label);
            resolve();
          }, 1000);
        };
        iframeRef.current?.addEventListener('load', onLoad);
      });
    }
  };

  const testVideoWithParams = async (videoId: string, label: string, params: string) => {
    log(`\n--- PROBANDO IFRAME CON PARAMS: ${label} (${videoId}) ---`);
    const url = `https://www.youtube.com/embed/${videoId}?${params}`;
    log(`URL: ${url}`);

    if (iframeRef.current) {
      iframeRef.current.src = url;
      await new Promise<void>((resolve) => {
        const onLoad = () => {
          iframeRef.current?.removeEventListener('load', onLoad);
          setTimeout(() => {
            measure(`${label} (${params})`);
            resolve();
          }, 1000);
        };
        iframeRef.current?.addEventListener('load', onLoad);
      });
    }
  };

  const testPlayerAPI = async (videoId: string, label: string) => {
    log(`\n--- PROBANDO PLAYER API: ${label} (${videoId}) ---`);
    
    try {
      await loadYouTubeAPI();
      log('YouTube API cargada');
      
      if (ytPlayerRef.current?.destroy) {
        ytPlayerRef.current.destroy();
      }
      
      if (!playerApiRef.current) {
        log('ERROR: contenedor Player API no disponible');
        return;
      }
      
      // Clear previous player
      playerApiRef.current.innerHTML = '';
      measurePlayerApi('antes de crear player');
      
      ytPlayerRef.current = new (window as any).YT.Player(playerApiRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          fs: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: any) => {
            log('Player API: onReady');
            measurePlayerApi('después de onReady');
            event.target.playVideo().catch((e: any) => log(`playVideo failed: ${e}`));
            // Measure after player is ready
            setTimeout(() => measurePlayerApi('tras playVideo'), 500);
          },
          onStateChange: (event: any) => {
            log(`Player API: state ${event.data}`);
          },
          onError: (event: any) => {
            log(`Player API: ERROR ${event.data}`);
          },
        },
      });
    } catch (e: any) {
      log(`Player API error: ${e.message}`);
    }
  };

  useEffect(() => {
    testVideo('dQw4w9WgXcQ', 'Rick Astley - Never Gonna Give You Up (known working)');
  }, []);

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h1>YouTube Iframe Diagnostic</h1>
      
      <section style={{ marginBottom: '24px' }}>
        <h2>Test 1: Iframe estándar</h2>
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            borderRadius: '12px',
            background: '#000',
            border: '2px dashed #B08D57',
          }}
        >
          <iframe
            ref={iframeRef}
            src="about:blank"
            title="Diagnostic"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
            }}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={() => testVideo('dQw4w9WgXcQ', 'Rick Astley (known working)')}>
            Test: Rick Astley
          </button>
          <button onClick={() => testVideo('jNQXAC9IVRw', 'Me at the zoo (first YouTube video)')}>
            Test: Me at the zoo
          </button>
          <button onClick={() => testVideo('9bZkp7q19f0', 'PSY - Gangnam Style')}>
            Test: Gangnam Style
          </button>
          <button onClick={() => measure()}>Medir ahora</button>
        </div>
        
        <div style={{ marginTop: '12px' }}>
          <h3>Test 1b: Parámetros extra</h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={() => testVideoWithParams('dQw4w9WgXcQ', 'Rick Astyle', 'playsinline=1&rel=0&modestbranding=1&fs=1&enablejsapi=1&widgetid=1')}>
              + enablejsapi + widgetid
            </button>
            <button onClick={() => testVideoWithParams('dQw4w9WgXcQ', 'Rick Astley', 'playsinline=1&rel=0&modestbranding=1&fs=1&iv_load_policy=3')}>
              + iv_load_policy=3
            </button>
            <button onClick={() => testVideoWithParams('dQw4w9WgXcQ', 'Rick Astley', 'playsinline=1&rel=0&modestbranding=1&fs=1&origin=' + encodeURIComponent(window.location.origin))}>
              + origin
            </button>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: '24px' }}>
        <h2>Test 2: YouTube IFrame Player API</h2>
        <div
          ref={playerApiRef}
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            borderRadius: '12px',
            background: '#000',
            border: '2px dashed #22c55e',
          }}
        />
        <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={() => testPlayerAPI('dQw4w9WgXcQ', 'Rick Astley')}>
            Player API: Rick Astley
          </button>
          <button onClick={() => testPlayerAPI('jNQXAC9IVRw', 'Me at the zoo')}>
            Player API: Me at the zoo
          </button>
          <button onClick={() => testPlayerAPI('9bZkp7q19f0', 'Gangnam Style')}>
            Player API: Gangnam Style
          </button>
          <button onClick={() => measurePlayerApi('manual')}>Medir Player API</button>
        </div>
      </section>

      <div style={{ marginTop: '16px', fontSize: '11px', fontFamily: 'monospace', maxHeight: '400px', overflow: 'auto', background: '#1e1e1e', color: '#0f0', padding: '12px', borderRadius: '8px' }}>
        {logs.map((log, i) => (
          <div key={i}>{log}</div>
        ))}
      </div>
    </div>
  );
}