import { useEffect, useState } from 'react';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { BookPage } from '@/experiences/book/components/BookPage';

function OrnamentalDivider() {
  return (
    <div className="flex items-center justify-center gap-2" aria-hidden="true">
      <span className="h-px w-12 bg-[#B08D57]/40" />
      <span className="text-[#B08D57] text-xs leading-none">✦</span>
      <span className="h-px w-12 bg-[#B08D57]/40" />
    </div>
  );
}

function LetterBody({ dedication, formatted }: { dedication: string | null; formatted: string | null }) {
  const dropCap = dedication && dedication.length > 80
    ? 'first-letter:text-4xl first-letter:font-serif first-letter:text-[#B08D57] first-letter:float-left first-letter:mr-0.5 first-letter:leading-[0.85]'
    : '';
  const paragraphs = dedication ? dedication.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) : [];
  return (
    <div className="h-full flex flex-col justify-center gap-4 overflow-y-auto">
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Dedicatoria</p>
      <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#2C2520]">Para nosotros</h2>
      <OrnamentalDivider />
      {paragraphs.length > 0 ? (
        <div className="space-y-4">
          {paragraphs.map((para, i) => (
            <p key={i} className={`whitespace-pre-line text-[15px] leading-[1.85] text-[#2C2520] ${i === 0 ? dropCap : ''}`}>
              {para}
            </p>
          ))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic">Aún no hay dedicatoria. Agrégala desde el Espacio personal.</p>
      )}
      {formatted && (
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">
          {formatted} · Con todo mi amor
        </p>
      )}
    </div>
  );
}

export function DedicationPage() {
  const { data } = useHomeData();
  const couple = (data as { couples?: { dedication: string | null; relationship_start: string | null; cover_media_id: string | null } } | null)?.couples;
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!couple?.cover_media_id) { setPhotoUrl(null); return; }
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseClient();
      const { data: media } = await supabase.from('media_assets').select('storage_path').eq('id', couple.cover_media_id).maybeSingle();
      if (!media?.storage_path) return;
      const url = await getSignedUrl(media.storage_path);
      if (!cancelled) setPhotoUrl(url);
    })();
    return () => { cancelled = true; };
  }, [couple?.cover_media_id]);

  const dedication = couple?.dedication?.trim() || null;
  const formatted = couple?.relationship_start
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(couple.relationship_start) ? `${couple.relationship_start}T00:00:00` : couple.relationship_start)
        .toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
      <BookPage
        side="left"
        borderClassName="border-0 md:border md:border-[#EAE5DC]"
        shadowClassName="shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]"
      >
        <div className="h-full flex flex-col items-center justify-center gap-6 text-center">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Nuestro pequeño universo</p>
          {photoUrl ? (
            <figure className="bg-white p-2 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[280px]">
              <img
                src={photoUrl}
                alt="Nuestro pequeño universo"
                className="w-full aspect-[4/5] object-cover object-center"
              />
            </figure>
          ) : (
            <div className="w-full max-w-[280px] aspect-[4/5] bg-[#F1EAE0] flex items-center justify-center text-[#B08D57] text-3xl">
              ✦
            </div>
          )}
          <p className="font-hand text-lg text-[#5C534A] -rotate-1">
            Mi lugar favorito siempre será contigo.
          </p>
        </div>
      </BookPage>

      <div className="hidden md:block">
        <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          <LetterBody dedication={dedication} formatted={formatted} />
        </BookPage>
      </div>

      <div className="md:hidden">
        <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
          <LetterBody dedication={dedication} formatted={formatted} />
        </BookPage>
      </div>
    </div>
  );
}