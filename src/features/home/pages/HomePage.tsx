import { useEffect, useState } from 'react';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { RelationshipCounter } from '@/features/home/components/RelationshipCounter';
import { PageContainer } from '@/components/layout/PageContainer';
import { useSongs } from '@/features/music/hooks/useSongs';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { Link } from 'react-router';
import {
  Image,
  Sparkles,
  ChevronRight,
  Plus,
  BookOpen,
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

function formatDateES(value: string): string {
  try {
    return format(new Date(`${value}T00:00:00`), 'd MMM yyyy', { locale: es });
  } catch {
    return value;
  }
}

function formatShortDateES(value: string): string {
  try {
    return format(new Date(`${value}T00:00:00`), 'd MMM', { locale: es });
  } catch {
    return value;
  }
}

function CoverPhoto({ coverUrl }: { coverUrl: string | null }) {
  if (!coverUrl) {
    return (
      <div className="flex items-center justify-center w-32 h-32 md:w-40 md:h-40 rounded-full bg-[#F7F1E9] border border-[#B08D57]/50 text-[#B08D57]">
        <Image className="w-10 h-10 md:w-12 md:h-12" />
      </div>
    );
  }
  return (
    <img
      src={coverUrl}
      alt="Portada de nuestra historia"
      className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-4 border-white shadow-md"
    />
  );
}

function MemoryCard({
  memory,
}: {
  memory: { id: string; title: string; memory_date: string; coverUrl: string | null };
}) {
  return (
    <Link
      to={`/app/gallery`}
      className="flex flex-col items-center gap-1.5 w-full group"
    >
      <div className="w-24 h-24 md:w-32 md:h-32 rounded-lg border border-[#EAE3D8] overflow-hidden shadow-sm group-hover:shadow-md transition-shadow relative bg-[#F7F1E9]">
        {memory.coverUrl ? (
          <img
            src={memory.coverUrl}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#B08D57]/40">
            <Image className="w-8 h-8 md:w-10 md:h-10" />
          </div>
        )}
      </div>
      <p className="text-[11px] md:text-sm font-medium text-[#3D352E] truncate text-center leading-tight">
        {memory.title}
      </p>
      <p className="text-[10px] text-[#8C7B65] uppercase tracking-[0.15em]">
        {formatShortDateES(memory.memory_date)}
      </p>
    </Link>
  );
}

export function HomePage() {
  const { data, isLoading } = useHomeData();
  const { data: songs } = useSongs();

  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const couple = data?.couples;

  useEffect(() => {
    let cancelled = false;
    setCoverUrl(null);
    const mediaId = couple?.cover_media_id;
    if (!mediaId) return;
    (async () => {
      const supabase = getSupabaseClient();
      const { data: media } = await supabase
        .from('media_assets')
        .select('storage_path')
        .eq('id', mediaId)
        .maybeSingle();
      if (!media?.storage_path || cancelled) return;
      const url = await getSignedUrl(media.storage_path);
      if (!cancelled) setCoverUrl(url);
    })();
    return () => { cancelled = true; };
  }, [couple?.cover_media_id]);

  if (isLoading) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center h-96 text-muted space-y-2">
          <p className="text-muted text-center">Cargando…</p>
        </div>
      </PageContainer>
    );
  }

  if (!data) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center h-96 text-muted space-y-2">
          <p className="text-muted text-center">No se encontró un álbum. Crea uno en Configuración.</p>
        </div>
      </PageContainer>
    );
  }

  if (!couple) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center h-96 text-muted space-y-2">
          <p className="text-muted text-center">No se encontró información de la pareja.</p>
        </div>
      </PageContainer>
    );
  }

  const start = couple.relationship_start;
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  const pastMemories = data.lastMemories
    .filter((m) => m.memory_date <= todayStr)
    .slice(0, 4);

  const mainSong = songs?.find((s) => s.is_main_song) ?? null;
  const nextDream = data.nextDream ?? null;

  return (
    <PageContainer>
      {/* 1. Hero editorial + acceso principal al libro */}
      <section className="mb-12 md:mb-16">
        <div className="flex flex-col md:flex-row md:items-start md:gap-8 gap-6">
          <div className="flex-shrink-0">
            <CoverPhoto coverUrl={coverUrl} />
          </div>
          <div className="flex-1">
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold text-[#3D352E] leading-tight mb-2">
              {couple.name ?? 'Our Little Universe'}
            </h1>
            <p className="font-serif text-lg md:text-xl italic text-[#6E6255] leading-relaxed mb-4 max-w-2xl">
              Un pequeño universo, una historia infinita.
            </p>
            {couple.dedication?.trim() && (
              <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-xl p-5 md:p-6 mb-6 max-w-2xl">
                <p className="font-serif text-base md:text-lg text-[#3D352E] leading-relaxed">
                  «{couple.dedication}»
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <Link
                to="/app/book"
                className="inline-flex items-center gap-2 rounded-full bg-[#B08D57] text-[#FAF8F5] px-5 py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Abrir nuestro libro <ChevronRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/app/gallery"
                className="inline-flex items-center gap-2 rounded-full border border-[#EAE3D8] bg-white text-[#3D352E] px-5 py-2.5 text-sm font-medium hover:bg-[#F7F1E9] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Nuevo recuerdo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Contador de tiempo juntos como tarjeta protagonista */}
      <section className="mb-12 md:mb-16">
        <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl p-6 md:p-8 overflow-hidden">
          <div className="flex flex-col items-center justify-center mb-8 md:mb-10 text-center">
            <div>
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] font-medium">Tiempo juntos</p>
              <p className="font-display text-xl font-semibold text-[#3D352E] mt-1">
                Juntos desde el {start ? formatDateES(start) : '…'}
              </p>
            </div>
          </div>
          <div className="flex items-baseline justify-center gap-2 md:gap-4 text-center">
            <RelationshipCounter start={start} />
          </div>
        </div>
      </section>

      {/* 3. Últimos recuerdos como tarjetas visuales */}
      <section className="mb-12 md:mb-16">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <h2 className="font-display text-xl md:text-2xl font-semibold text-[#3D352E]">Últimos recuerdos</h2>
          {pastMemories.length > 0 && (
            <Link
              to="/app/gallery"
              className="text-xs tracking-[0.18em] uppercase text-[#B08D57] hover:text-[#9A7A4E] transition-colors"
            >
              Ver todos <ChevronRight className="w-3 h-3 inline" />
            </Link>
          )}
        </div>
        {pastMemories.length === 0 ? (
          <p className="text-center text-[#8C7B65] italic">Aún no hay recuerdos guardados. Añade el primero.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 md:gap-4">
            {pastMemories.map((m) => (
              <MemoryCard key={m.id} memory={m} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Fila de accesos rápidos / micro-widgets (2 columnas) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Canción principal */}
        <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl p-5 md:p-6 flex items-center gap-4 md:gap-6 overflow-hidden group">
          <div className="flex-shrink-0 w-20 h-20 md:w-24 md:h-24 rounded-xl bg-[#F7F1E9] border border-[#B08D57]/40 flex items-center justify-center">
            {mainSong?.cover_url ? (
              <img src={mainSong.cover_url} alt="" className="w-full h-full object-cover rounded-lg" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#B08D57]">
                <MusicIcon />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] font-medium">Canción principal</p>
            <p className="font-serif text-base md:text-lg font-semibold text-[#3D352E] leading-tight mb-1 truncate">
              {mainSong?.title ?? 'Nuestra canción'}
            </p>
            <p className="text-xs text-[#8C7B65] truncate">
              {mainSong?.artist ? mainSong.artist : 'Aún no han elegido su canción'}
            </p>
          </div>
          <Link
            to="/app/music"
            className="shrink-0 text-xs tracking-[0.18em] uppercase font-medium text-[#B08D57] hover:text-[#9A7A4E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            Abrir en Música <ChevronRight className="w-3 h-3 inline" />
          </Link>
        </div>

        {/* Próxima meta o cápsula */}
        <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl p-5 md:p-6 flex items-center gap-4 md:gap-6 overflow-hidden">
          <div className="flex-shrink-0 w-20 h-20 md:w-24 md:h-24 rounded-xl bg-[#F7F1E9] border border-[#B08D57]/40 flex items-center justify-center">
            {nextDream?.coverUrl ? (
              <img
                src={nextDream.coverUrl}
                alt=""
                className="w-full h-full object-cover rounded-lg"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <Sparkles className="w-8 h-8 md:w-10 md:h-10 text-[#B08D57]" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] font-medium">Próximo sueño</p>
            <p className="font-serif text-base md:text-lg font-semibold text-[#3D352E] leading-tight mb-1 truncate">
              {nextDream?.title ?? 'Viajar juntos'}
            </p>
            {nextDream?.target_date ? (
              <p className="text-xs text-[#8C7B65]">
                Meta para el {formatDateES(nextDream.target_date)}
              </p>
            ) : (
              <p className="text-xs text-[#8C7B65]">
                {nextDream ? 'Una meta por cumplir juntos' : 'Aún no han definido su próximo sueño'}
              </p>
            )}
          </div>
          <Link
            to="/app/bucket-list"
            className="shrink-0 text-xs tracking-[0.18em] uppercase font-medium text-[#B08D57] hover:text-[#9A7A4E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            Ver futuro <ChevronRight className="w-3 h-3 inline" />
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}

function MusicIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-8 h-8"
      aria-hidden="true"
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}
