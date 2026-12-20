import { useEffect, useState } from 'react';
import { useTimeline } from '@/features/timeline/hooks/useTimeline';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { PageContainer } from '@/components/layout/PageContainer';
import { getMediaOfMemories, getSignedUrl } from '@/features/memories/services/media.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

function formatDateShortES(value: string): string {
  try {
    return format(new Date(`${value}T00:00:00`), 'd MMM', { locale: es });
  } catch {
    return value;
  }
}

export function TimelinePage() {
  const { data: chapters, coupleId } = useChapters();
  const [year, setYear] = useState<number | undefined>();
  const [favorite, setFavorite] = useState(false);
  const [chapterId, setChapterId] = useState<string | undefined>();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data: memories } = useTimeline({ year, favorite, chapterId, from: from || undefined, to: to || undefined });

  // Resolver miniaturas de portada por recuerdo
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const memList = memories ?? [];
    if (!memList.length || !coupleId) return;
    (async () => {
      const media = await getMediaOfMemories(
        coupleId,
        (memList as { id: string }[]).map((m) => m.id),
      );
      const byMemory = new Map<string, { storage_path: string; position: number }[]>();
      for (const m of media) {
        if (m.media_type !== 'IMAGE') continue;
        const list = byMemory.get(m.memory_id ?? '') ?? [];
        list.push({ storage_path: m.storage_path, position: m.position ?? 0 });
        byMemory.set(m.memory_id ?? '', list);
      }
      const next: Record<string, string> = {};
      for (const mem of memList) {
        const candidates = byMemory.get(mem.id);
        if (!candidates?.length) continue;
        candidates.sort((a, b) => a.position - b.position);
        const url = await getSignedUrl(candidates[0].storage_path).catch(() => null);
        if (url) next[mem.id] = url;
      }
      setCoverUrls(next);
    })();
  }, [memories]);

  const chapterTitle = (id: string | null): string => {
    if (!id) return '';
    const c = chapters?.find((ch) => ch.id === id);
    return c ? c.title : '';
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  const pastMemories = (memories ?? []).filter((m) => m.memory_date <= todayStr);
  const futureMemories = (memories ?? []).filter((m) => m.memory_date > todayStr);

  const groupedPast = pastMemories.reduce<Record<string, typeof memories>>((acc, m) => {
    const y = m.memory_date.slice(0, 4);
    if (!acc[y]) acc[y] = [];
    acc[y]!.push(m);
    return acc;
  }, {});

  const years = Object.keys(groupedPast).sort((a, b) => Number(b) - Number(a));

  return (
    <PageContainer>
      {/* Encabezado: título y filtros en filas separadas en móvil */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-text">Línea de tiempo</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={year ?? ''}
            onChange={(e) => setYear(e.target.value ? Number(e.target.value) : undefined)}
            className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm"
          >
            <option value="">Todos los años</option>
            {Array.from(new Set((memories ?? []).map((m) => m.memory_date.slice(0, 4)))).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <select
            value={chapterId ?? ''}
            onChange={(e) => setChapterId(e.target.value || undefined)}
            className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm"
          >
            <option value="">Todas las etapas</option>
            {chapters?.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-primary/60 px-3 py-2 bg-background text-sm" />
          <button
            onClick={() => setFavorite((v) => !v)}
            className={`rounded-lg px-3 py-2 text-sm ${favorite ? 'bg-secondary text-surface' : 'border border-primary/60'}`}
          >
            Favoritos
          </button>
        </div>
      </div>

      {/* Eventos futuros: bloque "En el horizonte" */}
      {futureMemories.length > 0 && (
        <section className="mb-8">
          <h2 className="font-display text-xl font-semibold text-[#B08D57] mb-3">En el horizonte</h2>
          <div className="space-y-3 border-l-2 border-[#B08D57]/40 pl-4">
            {futureMemories.map((m) => (
              <div key={m.id} className="relative rounded-xl bg-[#FAF7F2] border border-[#B08D57]/40 p-4">
                <div className="absolute -left-4 top-3 w-3 h-3 rounded-full bg-[#B08D57] border-2 border-[#FAF7F2] z-10" aria-hidden="true" />
                <p className="text-xs text-[#8C7B65] mb-1">{formatDateShortES(m.memory_date)} <span className="text-[9px] tracking-[0.18em] uppercase text-[#B08D57] font-medium ml-2">Próximo viaje</span></p>
                <h3 className="font-medium text-[#3D352E]">{m.title}</h3>
                {m.description && <p className="text-sm text-[#6E6255] mt-1">{m.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recuerdos pasados agrupados por año */}
      {years.map((y) => (
        <section key={y} className="mb-8">
          <h2 className="font-display text-xl font-semibold text-text mb-3">{y}</h2>
          <div className="relative border-l-2 border-primary/40 pl-4">
            <span className="absolute -left-[calc(50%+1px)] top-0 h-full w-[1px] bg-primary/40 hidden md:block" aria-hidden="true" />
            {groupedPast[y]?.map((m, idx) => {
              const isLast = idx === (groupedPast[y]?.length ?? 1) - 1;
              const chTitle = chapterTitle(m.chapter_id);
              return (
                <div key={m.id} className="relative rounded-xl bg-surface border border-primary/50 p-4 mb-3 last:mb-0">
                  <div className="absolute -left-[calc(50%+8px)] top-3 w-3 h-3 rounded-full bg-[#FAF7F2] border-2 border-primary/60 z-10" aria-hidden="true" />
                  {!isLast && (
                    <span className="absolute -left-[calc(50%+1px)] top-[3.75rem] bottom-1 w-[1px] bg-primary/40 hidden md:block" aria-hidden="true" />
                  )}
                  <div className="flex flex-col md:flex-row md:items-start gap-3">
                    {coverUrls[m.id] && (
                      <img
                        src={coverUrls[m.id]}
                        alt=""
                        className="w-20 h-20 md:w-24 md:h-24 rounded-lg object-cover border border-primary/40 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-xs text-muted">{formatDateShortES(m.memory_date)}</p>
                        {chTitle && (
                          <span className="text-[9px] tracking-[0.15em] uppercase font-medium text-[#B08D57]">
                            {chTitle}
                          </span>
                        )}
                      </div>
                      <h3 className="font-medium text-text">{m.title}</h3>
                      {m.description && <p className="text-sm text-secondary mt-1">{m.description}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {(!memories || memories.length === 0) && (
        <p className="text-muted text-center mt-8">No hay recuerdos.</p>
      )}
    </PageContainer>
  );
}
