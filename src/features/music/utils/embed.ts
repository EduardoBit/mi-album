export type EmbedPlatform = 'spotify' | 'youtube' | 'apple' | 'other';

export type EmbedInfo = {
  platform: EmbedPlatform;
  label: string;
  embedUrl: string | null;
  videoId: string | null;
};

function spotifyEmbed(url: URL): string | null {
  const m = url.pathname.match(/\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
  if (!m) return null;
  return `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator&theme=0`;
}

export function extractYouTubeId(url: URL): string | null {
  const hostname = url.hostname.toLowerCase();
  const pathname = url.pathname;
  const searchParams = url.searchParams;

  // youtu.be/VIDEO_ID
  if (hostname === 'youtu.be') {
    const id = pathname.slice(1).split('/')[0];
    return id || null;
  }

  // youtube.com/watch?v=VIDEO_ID
  if (searchParams.has('v')) {
    return searchParams.get('v');
  }

  // youtube.com/embed/VIDEO_ID
  // youtube.com/shorts/VIDEO_ID
  // youtube.com/live/VIDEO_ID
  const embedMatch = pathname.match(/^\/(embed|shorts|live)\/([\w-]+)/);
  if (embedMatch) {
    return embedMatch[2];
  }

  // youtube.com/v/VIDEO_ID (legacy)
  const vMatch = pathname.match(/^\/v\/([\w-]+)/);
  if (vMatch) {
    return vMatch[1];
  }

  return null;
}

export function getEmbedInfo(rawUrl: string | null | undefined): EmbedInfo {
  if (!rawUrl) return { platform: 'other', label: 'esta plataforma', embedUrl: null, videoId: null };
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { platform: 'other', label: 'esta plataforma', embedUrl: null, videoId: null };
  }
  const host = url.hostname.toLowerCase();
  if (host.includes('spotify.com')) {
    return { platform: 'spotify', label: 'Spotify', embedUrl: spotifyEmbed(url), videoId: null };
  }
  if (host.includes('youtube.com') || host.includes('youtu.be')) {
    const videoId = extractYouTubeId(url);
    return {
      platform: 'youtube',
      label: 'YouTube',
      embedUrl: videoId ? `https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1&fs=1` : null,
      videoId,
    };
  }
  if (host.includes('music.apple.com')) {
    const path = url.pathname;
    return { platform: 'apple', label: 'Apple Music', embedUrl: `https://embed.music.apple.com${path}`, videoId: null };
  }
  return { platform: 'other', label: 'esta plataforma', embedUrl: null, videoId: null };
}
