import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useLetters } from '@/features/letters/hooks/useLetters';
import { LetterEnvelope } from '@/features/letters/components/LetterEnvelope';
import { LetterEditor } from '@/features/letters/components/LetterEditor';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { BookPage } from '@/experiences/book/components/BookPage';
import { letterCategoryLabel, normalizeLetterCategory, type Letter } from '@/features/letters/types/letter.types';

type Mode = 'buzon' | 'favoritas' | 'futuro' | 'notas';
type LetterWithLock = Letter & { locked: boolean };

const PAGE_SIZE = 4;

function formatLongDate(value: string | null | undefined): string | null {
  if (!value) return null;
  return new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

function daysUntil(value: string | null): number | null {
  if (!value) return null;
  return Math.ceil((new Date(value).getTime() - Date.now()) / 86400000);
}

function countdownText(value: string | null): string | null {
  const d = daysUntil(value);
  if (d == null) return null;
  if (d <= 0) return 'Su momento ha llegado.';
  if (d === 1) return 'Falta 1 día para abrir esta carta.';
  return `Faltan ${d} días para abrir esta carta.`;
}

function isReadable(l: LetterWithLock): boolean {
  return !l.locked && l.content != null;
}

function OrnamentalDivider() {
  return (
    <div className="flex items-center justify-center gap-2" aria-hidden="true">
      <span className="h-px w-12 bg-[#B08D57]/40" />
      <span className="text-[#B08D57] text-xs leading-none">✦</span>
      <span className="h-px w-12 bg-[#B08D57]/40" />
    </div>
  );
}

function LettersTabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const tabs: { key: Mode; label: string }[] = [
    { key: 'buzon', label: 'Buzón' },
    { key: 'favoritas', label: 'Favoritas' },
    { key: 'futuro', label: 'Del futuro' },
    { key: 'notas', label: 'Notas' },
  ];
  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5 shrink-0" aria-label="Modos de Cartas para nosotros">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2.5 py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
            mode === t.key ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
          }`}
          aria-pressed={mode === t.key}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}

function Pagination({ page, count, onPrev, onNext }: { page: number; count: number; onPrev: () => void; onNext: () => void }) {
  const btn = 'text-[#B08D57] text-base leading-none px-2 py-1 rounded disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]';
  return (
    <div className="flex items-center justify-center gap-3 shrink-0">
      <button onClick={onPrev} disabled={page <= 1} className={btn} aria-label="Página anterior">‹</button>
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#8C7B65]">{page} / {count}</p>
      <button onClick={onNext} disabled={page >= count} className={btn} aria-label="Página siguiente">›</button>
    </div>
  );
}

export function BookLettersPage() {
  const { data: letters, coupleId, create, favorite } = useLetters();
  const { data: profiles } = useProtagonists();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>('buzon');
  const [openId, setOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [showEditor, setShowEditor] = useState(false);

  if (!letters) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <BookPage side="left" borderClassName="border-0 md:border md:border-[#EAE5DC]">
          <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo VI · Cartas para nosotros</p>
            <p className="text-[#8A7C70] italic text-sm px-4">Abriendo el buzón…</p>
          </div>
        </BookPage>
        <div className="hidden md:block">
          <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]">
            <div className="h-full flex items-center justify-center" aria-hidden="true">
              <span className="text-[#B08D57]">✦</span>
            </div>
          </BookPage>
        </div>
      </div>
    );
  }

  const him = profiles?.find((p) => p.role === 'HIM') ?? null;
  const her = profiles?.find((p) => p.role === 'HER') ?? null;

  const authorOf = (l: LetterWithLock): string | null => {
    if (him?.user_id && l.created_by === him.user_id) return him.name?.trim() || 'Él';
    if (her?.user_id && l.created_by === her.user_id) return her.name?.trim() || 'Ella';
    if (him?.user_id && l.created_by !== him.user_id) return her?.name?.trim() || 'Ella';
    if (her?.user_id && l.created_by !== her.user_id) return him?.name?.trim() || 'Él';
    return null;
  };

  const recipientOf = (l: LetterWithLock): string | null => {
    if (him?.user_id && l.created_by === him.user_id) return her?.name?.trim() || 'Ella';
    if (her?.user_id && l.created_by === her.user_id) return him?.name?.trim() || 'Él';
    if (him?.user_id && l.created_by !== him.user_id) return him?.name?.trim() || 'Él';
    if (her?.user_id && l.created_by !== her.user_id) return her?.name?.trim() || 'Ella';
    return null;
  };

  const byCreatedDesc = (list: LetterWithLock[]) => [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const buzonList = byCreatedDesc(letters);
  const favoritesList = byCreatedDesc(letters.filter((l) => l.is_favorite && isReadable(l)));
  const futureList = letters
    .filter((l) => !isReadable(l))
    .sort((a, b) => (a.available_at ?? '').localeCompare(b.available_at ?? ''));
  const notesList = byCreatedDesc(letters.filter((l) => isReadable(l) && normalizeLetterCategory(l.category) === 'nota'));

  const listByMode: Record<Mode, LetterWithLock[]> = {
    buzon: buzonList,
    favoritas: favoritesList,
    futuro: futureList,
    notas: notesList,
  };
  const list = listByMode[mode];
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageList = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const notesLeft = pageList.slice(0, 2);
  const notesRight = pageList.slice(2, 4);
  const selected = list.find((l) => l.id === openId) ?? list.find(isReadable) ?? list[0] ?? null;

  const scrollToDetail = () => {
    window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('[data-letters-detail]').forEach((el) => {
        if (el.offsetParent !== null) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }, 60);
  };

  const selectLetter = (l: LetterWithLock) => {
    setOpenId(l.id);
    scrollToDetail();
  };

  const changeMode = (m: Mode) => {
    setMode(m);
    setPage(1);
    setOpenId(null);
  };

  const changePage = (n: number) => {
    const clamped = Math.min(Math.max(1, n), pageCount);
    setPage(clamped);
    const slice = list.slice((clamped - 1) * PAGE_SIZE, clamped * PAGE_SIZE);
    setOpenId(slice[0]?.id ?? null);
  };

  const writeButton = (
    <button
      onClick={() => setShowEditor(true)}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#B08D57]/60 px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[#B08D57] hover:bg-[#B08D57]/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
    >
      ✎ Escribir nueva carta
    </button>
  );

  const fromToLine = (l: LetterWithLock) => {
    const author = authorOf(l);
    const recipient = recipientOf(l);
    if (!author && !recipient) return null;
    return (
      <p className="text-sm text-[#8A7C70] italic">
        {author ? `De ${author}` : ''}
        {author && recipient ? ' para ' : ''}
        {recipient ?? ''}
      </p>
    );
  };

  const renderNoteCard = (l: LetterWithLock, index: number) => {
    const author = authorOf(l);
    return (
      <button
        key={l.id}
        onClick={() => selectLetter(l)}
        className={`w-full text-left bg-[#FBF3DF] border border-[#B08D57]/35 shadow-[0_6px_16px_rgba(44,37,32,0.08)] p-4 space-y-2 transition-transform duration-200 hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
          index % 2 ? 'rotate-1' : '-rotate-1'
        } ${selected?.id === l.id ? 'ring-2 ring-[#B08D57]/60' : ''}`}
      >
        <p className="font-hand text-[22px] leading-snug text-[#5C534A] whitespace-pre-line line-clamp-6">{l.content ?? ''}</p>
        <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.18em] uppercase text-[#8A7C70]">
          <span className="truncate">{author ?? 'Nosotros'} · {formatLongDate(l.created_at)}</span>
          {l.is_favorite && <span aria-label="Favorita">❤️</span>}
        </div>
      </button>
    );
  };

  const renderSealed = (l: LetterWithLock) => (
    <div className="h-full flex flex-col items-center justify-center gap-4 text-center overflow-y-auto scrollbar-none md:pt-11 px-4">
      <div className="relative w-full max-w-[320px] rounded-xl border border-[#B08D57]/40 bg-[#EFE6D4] shadow-[0_10px_24px_rgba(44,37,32,0.10)] overflow-hidden px-6 pt-20 pb-6">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-12 pointer-events-none"
          style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)', backgroundColor: 'rgba(176,141,87,0.20)' }}
        />
        <div
          aria-hidden="true"
          className="absolute top-7 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#8A7C70] text-white flex items-center justify-center shadow-sm"
        >
          <Lock className="w-4 h-4" aria-hidden="true" />
        </div>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mb-1.5">{letterCategoryLabel(l.category)}</p>
        <h3 className="font-display text-xl font-semibold text-[#2C2520] leading-tight">{l.title}</h3>
        <div className="mt-2">{fromToLine(l)}</div>
        {l.available_at && (
          <p className="text-[10px] tracking-[0.18em] uppercase text-[#8A7C70] mt-3">Se abre el {formatLongDate(l.available_at)}</p>
        )}
      </div>
      <p className="font-hand text-2xl text-[#B08D57] leading-snug">«Algunas palabras merecen esperar su momento»</p>
      <p className="text-sm text-[#8A7C70]">{countdownText(l.available_at)}</p>
      {normalizeLetterCategory(l.category) === 'capsula' && (
        <p className="text-xs text-[#8A7C70] italic max-w-[320px]">Una cápsula de quienes son hoy, para reencontrarla dentro de unos años.</p>
      )}
      {normalizeLetterCategory(l.category) === 'futuro' && (
        <p className="text-xs text-[#8A7C70] italic max-w-[320px]">Un mensaje pensado para un día señalado.</p>
      )}
    </div>
  );

  const renderLetterPaper = (l: LetterWithLock) => {
    if (!isReadable(l)) return renderSealed(l);
    const content = l.content ?? '';
    const author = authorOf(l);
    const signature = author && !content.toLowerCase().includes(author.toLowerCase()) ? author : null;
    return (
      <div className="h-full flex flex-col gap-4 md:pt-11">
        <div className="relative bg-[#FFFBF2] border border-[#E7DCC8] shadow-[0_10px_24px_rgba(44,37,32,0.10)] px-6 py-6 md:px-8 md:py-8 pb-4 h-full flex flex-col overflow-hidden">
          <div aria-hidden="true" className="absolute inset-2 border border-[#B08D57]/25 pointer-events-none" />
          <div className="relative flex flex-col h-full overflow-hidden space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#8A7C70]">Escrita el {formatLongDate(l.created_at)}</p>
                <span className="inline-block text-[9px] tracking-[0.2em] uppercase text-[#8A7C70] border border-[#B08D57]/40 rounded-full px-2 py-0.5">
                  {letterCategoryLabel(l.category)}
                </span>
              </div>
              <button
                onClick={() => favorite.mutate({ id: l.id, value: !l.is_favorite })}
                disabled={favorite.isPending}
                aria-label={l.is_favorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
                className="text-xl leading-none disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
              >
                {l.is_favorite ? '❤️' : '♡'}
              </button>
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#2C2520] leading-tight">{l.title}</h3>
            {fromToLine(l)}
            <div className="h-px bg-[#B08D57]/30" />
            <div className="text-[15px] leading-[1.9] text-[#2C2520] whitespace-pre-line flex-1 min-h-0 overflow-y-auto pr-2 pb-6 scrollbar-thin">{content}</div>
            {signature && <p className="font-hand text-2xl text-[#B08D57] leading-snug pt-6">Con amor, {signature}</p>}
          </div>
        </div>
      </div>
    );
  };

  const renderEnvelopeGrid = (emptyText: string) => (
    <>
      {pageList.length ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 content-start">
          {pageList.map((l) => (
            <LetterEnvelope
              key={l.id}
              letter={l}
              active={selected?.id === l.id}
              authorName={authorOf(l)}
              recipientName={recipientOf(l)}
              onOpen={() => selectLetter(l)}
            />
          ))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">{emptyText}</p>
      )}
    </>
  );

  const renderFutureList = () => (
    <>
      {futureList[0]?.available_at && (
        <p className={`text-center text-sm text-[#8A7C70] ${futureList.length === 1 ? 'hidden md:block' : ''}`}>
          Próxima apertura: <span className="font-medium text-[#2C2520]">{formatLongDate(futureList[0].available_at)}</span>
        </p>
      )}
      {pageList.length ? (
        <div className={`${futureList.length === 1 ? 'hidden md:block ' : ''}space-y-2`}>
          {pageList.map((l) => (
            <button
              key={l.id}
              onClick={() => selectLetter(l)}
              className={`w-full text-left rounded-lg border bg-[#EFE6D4]/70 p-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
                selected?.id === l.id ? 'border-[#B08D57] ring-1 ring-[#B08D57]/50' : 'border-[#B08D57]/30 hover:bg-[#EFE6D4]'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#2C2520] truncate">{l.title}</span>
                <Lock className="w-3.5 h-3.5 text-[#8A7C70] shrink-0" aria-hidden="true" />
              </span>
              <span className="block text-xs text-[#8A7C70] mt-0.5">
                {[fromToText(l), letterCategoryLabel(l.category), l.available_at ? `Se abre el ${formatLongDate(l.available_at)}` : null].filter(Boolean).join(' · ')}
              </span>
              <span className="block text-[10px] tracking-[0.16em] uppercase text-[#B08D57] mt-1">{countdownText(l.available_at)}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Cuando llegue el momento… Aún no hay cartas programadas.</p>
      )}
    </>
  );

  const fromToText = (l: LetterWithLock): string | null => {
    const author = authorOf(l);
    const recipient = recipientOf(l);
    if (!author && !recipient) return null;
    return `${author ? `De ${author}` : ''}${author && recipient ? ' para ' : ''}${recipient ?? ''}`;
  };

  const renderLeft = () => (
    <div className="h-full flex flex-col gap-4 overflow-y-auto scrollbar-none">
      <LettersTabs mode={mode} onChange={changeMode} />
      <div className="text-center space-y-2 shrink-0">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Capítulo VI · Cartas para nosotros</p>
        <p className="font-hand text-lg lg:text-xl text-[#B08D57] leading-snug px-2">
          «Hay cosas que quiero decirte hoy, y otras que quiero que descubras cuando llegue el momento»
        </p>
      </div>
      <OrnamentalDivider />
      {mode === 'notas' ? (
        notesLeft.length ? (
          <div className="space-y-3">{notesLeft.map((l, i) => renderNoteCard(l, i))}</div>
        ) : (
          <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Tu rincón de pequeñas notas espera la primera frase.</p>
        )
      ) : mode === 'futuro' ? (
        renderFutureList()
      ) : mode === 'favoritas' ? (
        renderEnvelopeGrid('Todavía no hay cartas favoritas. Marca una con ♡ para guardarla aquí.')
      ) : (
        renderEnvelopeGrid('Aún no hay cartas en el buzón. La primera palabra está por escribirse.')
      )}
      <div className="mt-auto pt-2 space-y-3 shrink-0">
        {pageCount > 1 && (
          <Pagination page={currentPage} count={pageCount} onPrev={() => changePage(currentPage - 1)} onNext={() => changePage(currentPage + 1)} />
        )}
        <div className="flex justify-center">{writeButton}</div>
      </div>
    </div>
  );

  const renderRight = () => {
    if (mode === 'notas') {
      return (
        <div className={`${notesRight.length === 0 && pageCount === 1 ? 'hidden md:flex' : 'flex'} h-full flex-col gap-4 overflow-y-auto scrollbar-none md:pt-11`}>
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">Nuestro rincón de pequeñas notas</p>
          {notesRight.length ? (
            <div className="space-y-3">{notesRight.map((l, i) => renderNoteCard(l, i + 2))}</div>
          ) : pageCount > 1 ? (
            <p className="text-[#8A7C70] italic text-sm text-center px-4 my-auto">Más notas en la siguiente página…</p>
          ) : (
            <div className="my-auto flex flex-col items-center gap-3 text-center px-6">
              <span className="text-[#B08D57] text-sm tracking-widest" aria-hidden="true">— ✦ —</span>
              <p className="font-hand text-2xl text-[#B08D57] leading-snug">Cada palabra pequeña guarda un pedazo de nuestro día</p>
              {writeButton}
            </div>
          )}
          {pageCount > 1 && (
            <div className="mt-auto pt-2">
              <Pagination page={currentPage} count={pageCount} onPrev={() => changePage(currentPage - 1)} onNext={() => changePage(currentPage + 1)} />
            </div>
          )}
        </div>
      );
    }
    if (!selected) {
      return (
        <div className="h-full flex flex-col items-center justify-center gap-4 text-center px-6 overflow-y-auto scrollbar-none md:pt-11">
          <p className="font-hand text-2xl text-[#B08D57] leading-snug">«Hay cosas que quiero decirte hoy…»</p>
          <p className="text-[#8A7C70] italic text-sm">Guarda aquí las palabras que quieres que perduren.</p>
          {writeButton}
        </div>
      );
    }
    return isReadable(selected) ? renderLetterPaper(selected) : renderSealed(selected);
  };

  const leftBorder = 'border-0 md:border md:border-[#EAE5DC]';
  const leftShadow = 'shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]';

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <BookPage side="left" borderClassName={leftBorder} shadowClassName={leftShadow}>
          {renderLeft()}
        </BookPage>

        <div className="hidden md:block" data-letters-detail>
          <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]">
            {renderRight()}
          </BookPage>
        </div>

        <div className={`md:hidden ${mode === 'notas' && notesRight.length === 0 && pageCount === 1 ? 'hidden' : ''}`} data-letters-detail>
          <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none" minHeightClassName="h-[85dvh] max-h-[85dvh]">
            {renderRight()}
          </BookPage>
        </div>
      </div>

      {showEditor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Escribir una carta">
          <div className="relative w-full max-w-lg max-h-[88vh] overflow-y-auto scrollbar-thin bg-[#FFFBF2] border border-[#E7DCC8] shadow-2xl p-6 md:p-8">
            <div aria-hidden="true" className="absolute inset-2 border border-[#B08D57]/25 pointer-events-none" />
          <div className="relative flex flex-col h-full space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-semibold text-[#2C2520]">Escribir una carta</h3>
                <button
                  onClick={() => setShowEditor(false)}
                  aria-label="Cerrar"
                  className="text-2xl leading-none text-[#8A7C70] hover:text-[#2C2520] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] rounded px-1"
                >
                  ×
                </button>
              </div>
              <p className="font-hand text-xl text-[#B08D57] leading-snug">«Hay cosas que quiero decirte hoy…»</p>
              <LetterEditor
                onSubmit={async (data) => {
                  if (!coupleId || !user) return;
                  const created = await create.mutateAsync({
                    couple_id: coupleId,
                    title: data.title.trim(),
                    content: data.content.trim(),
                    category: data.category,
                    available_at: data.available_at,
                    created_by: user.id,
                  });
                  setShowEditor(false);
                  setMode('buzon');
                  setPage(1);
                  setOpenId(created.id);
                }}
                onCancel={() => setShowEditor(false)}
              />
              {create.isPending && <p className="text-xs text-[#B08D57]">Guardando la carta…</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
