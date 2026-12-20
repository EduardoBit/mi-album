import { useEffect, useState } from 'react';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl } from '@/features/memories/services/media.service';

export function BookBackdrop({ dimmed = false }: { dimmed?: boolean }) {
  const { data } = useHomeData();
  const coverMediaId = (data as { couples?: { cover_media_id: string | null } } | null)?.couples?.cover_media_id ?? null;
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!coverMediaId) { setCoverUrl(null); return; }
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseClient();
      const { data: media } = await supabase.from('media_assets').select('storage_path').eq('id', coverMediaId).maybeSingle();
      if (!media?.storage_path) return;
      const url = await getSignedUrl(media.storage_path);
      if (!cancelled) setCoverUrl(url);
    })();
    return () => { cancelled = true; };
  }, [coverMediaId]);

  return (
    <div
      className={`fixed inset-0 overflow-hidden pointer-events-none transition-opacity duration-500 ${dimmed ? 'opacity-0' : 'opacity-100'}`}
      aria-hidden="true"
    >
      {coverUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center scale-105 blur-[3px]"
          style={{ backgroundImage: `url(${coverUrl})` }}
        />
      )}
      <div className="absolute inset-0 bg-[#EAE5DC]/60 md:bg-[#EAE5DC]/40" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 45%, rgba(44,37,32,0.10) 100%)',
        }}
      />
    </div>
  );
}