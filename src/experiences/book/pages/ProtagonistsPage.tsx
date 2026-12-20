import React, { useEffect, useState } from 'react';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { QUIZ_QUESTIONS } from '@/features/protagonists/types/protagonist.types';
import type { ProtagonistProfile } from '@/features/protagonists/types/protagonist.types';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl } from '@/features/memories/services/media.service';
import { BookPage } from '@/experiences/book/components/BookPage';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { useSongs } from '@/features/music/hooks/useSongs';
import { useNavigate } from 'react-router';
import { Utensils, MessageSquare, Heart, Star } from 'lucide-react';

type Scene = 'intro' | 'profiles' | 'love' | 'us' | 'game';

const SCENES: { key: Scene; label: string }[] = [
  { key: 'intro', label: 'PRESENTACIÓN' },
  { key: 'profiles', label: 'Él & Ella' },
  { key: 'love', label: 'Lo que amo' },
  { key: 'us', label: 'Nosotros' },
  { key: 'game', label: 'Juego & Carta' },
];

function useSignedUrl(mediaId: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!mediaId) { setUrl(null); return; }
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseClient();
      const { data: media } = await supabase.from('media_assets').select('storage_path').eq('id', mediaId).maybeSingle();
      if (!media?.storage_path) return;
      const signed = await getSignedUrl(media.storage_path);
      if (!cancelled) setUrl(signed);
    })();
    return () => { cancelled = true; };
  }, [mediaId]);
  return url;
}

function formatBirthday(value: string | null): string | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
}

function formatRelDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

function seeItems(text: string | null): string[] {
  if (!text) return [];
  const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
  if (lines.length > 1) return lines;
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  if (sentences.length > 1) return sentences;
  return text.split(/(?=\s[A-ZÁÉÍÓÚÜÑ])/).map((s) => s.trim()).filter(Boolean);
}

function OrnamentalDivider({ className }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-2 ${className ?? ''}`} aria-hidden="true">
      <span className="h-px w-12 bg-[#B08D57]/40" />
      <span className="text-[#B08D57] text-xs leading-none">✦</span>
      <span className="h-px w-12 bg-[#B08D57]/40" />
    </div>
  );
}

function BookTabs({ scene, setScene }: { scene: Scene; setScene: (s: Scene) => void }) {
  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 shrink-0 scrollbar-none pt-2 md:pt-10 pb-3 px-1 md:px-6 md:absolute md:top-5 md:left-6 md:right-8 md:flex-nowrap md:justify-center md:border-b border-[#EAE5DC]/40">
      {SCENES.map((s) => (
        <button
          key={s.key}
          onClick={() => setScene(s.key)}
          className={`shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase rounded-full px-2 sm:px-2.5 py-1 sm:py-1.5 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${
            scene === s.key ? 'bg-[#B08D57]/10 border-[#B08D57]/50 text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70] hover:text-[#2C2520]'
          }`}
        >
          {s.label}
        </button>
      ))}
    </nav>
  );
}

function ProfileCard({ profile, label }: { profile: ProtagonistProfile | null; label: string }) {
  const portrait = useSignedUrl(profile?.portrait_media_id ?? null);
  if (!profile) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 text-center">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">{label}</p>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay perfil. Complétalo en el Espacio personal.</p>
      </div>
    );
  }
  const rows: { label: string; value: string | null }[] = [
    { label: 'Cumpleaños', value: formatBirthday(profile.birthday) },
    { label: 'Le gusta', value: profile.likes },
    { label: 'No le gusta', value: profile.dislikes },
    { label: 'Lo que lo/la hace único', value: profile.unique_trait },
  ];
  return (
    <div className="w-full flex flex-col items-center gap-3 py-2 text-center my-auto">
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">{label}</p>
      {portrait ? (
        <figure className="shrink-0 bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-36 sm:w-40 aspect-[3/4] rotate-1 overflow-hidden">
          <img src={portrait} alt={profile.name ?? label} className="block w-full h-full object-cover object-center" />
        </figure>
      ) : (
        <div className="shrink-0 w-36 sm:w-40 aspect-[3/4] bg-[#F1EAE0]/70 border border-dashed border-[#B08D57]/50 flex flex-col items-center justify-center gap-1.5 text-[#B08D57] px-3">
          <span className="text-2xl leading-none" aria-hidden="true">✦</span>
          <span className="text-[11px] text-[#8A7C70] italic">Sin foto aún</span>
        </div>
      )}
      <h3 className="font-display text-xl md:text-2xl font-semibold text-[#2C2520]">{profile.name ?? 'Sin nombre'}</h3>
      {profile.nickname && <p className="font-hand text-lg text-[#B08D57] -rotate-1">{profile.nickname}</p>}
      {profile.personality && <p className="text-sm text-[#5C534A] italic">{profile.personality}</p>}
      <dl className="w-full max-w-[220px] grid grid-cols-1 gap-2 text-left">
        {rows.filter((r) => r.value).map((r) => (
          <div key={r.label} className="space-y-0.5">
            <dt className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57]">{r.label}</dt>
            <dd className="text-sm text-[#2C2520]">{r.value}</dd>
          </div>
        ))}
      </dl>
      {profile.catchphrase && (
        <p className="font-hand text-lg text-[#5C534A]">“{profile.catchphrase}”</p>
      )}
    </div>
  );
}

function LoveNotes({ notes, photo, title }: { notes: string[]; photo: string | null; title: string }) {
  return (
    <div className="w-full flex flex-col items-center gap-4 py-2 text-center my-auto">
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">{title}</p>
      {photo ? (
        <figure className="shrink-0 bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[220px] aspect-[3/4] rotate-1 overflow-hidden">
          <img src={photo} alt="" className="block border-0 w-full h-full object-cover object-center" />
        </figure>
      ) : (
        <div className="shrink-0 w-full max-w-[220px] aspect-[3/4] bg-[#F1EAE0]/70 border border-dashed border-[#B08D57]/50 flex flex-col items-center justify-center gap-1.5 text-[#B08D57] px-3">
          <span className="text-2xl leading-none" aria-hidden="true">✦</span>
          <span className="text-[11px] text-[#8A7C70] italic">Sin foto aún</span>
        </div>
      )}
      {notes.length > 0 ? (
        <div className="flex flex-wrap justify-center gap-3 w-full max-w-[240px]">
          {notes.map((n, i) => (
            <span
              key={`${n}-${i}`}
              className={`font-hand text-xl md:text-2xl text-[#5C534A] bg-[#F1EAE0]/70 rounded px-2 py-1 ${i % 2 === 0 ? '-rotate-1' : 'rotate-1'}`}
            >
              {n}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-[#8A7C70] italic text-sm">Aún no hay anotaciones.</p>
      )}
    </div>
  );
}

export function ProtagonistsPage() {
  const { data: profiles } = useProtagonists();
  const { data: songs } = useSongs();
  const navigate = useNavigate();
  const [scene, setScene] = useState<Scene>('intro');

  const him = profiles?.find((p) => p.role === 'HIM') ?? null;
  const her = profiles?.find((p) => p.role === 'HER') ?? null;
  const both = profiles?.find((p) => p.role === 'BOTH') ?? null;

  const himPortrait = useSignedUrl(him?.portrait_media_id ?? null);
  const herPortrait = useSignedUrl(her?.portrait_media_id ?? null);
  const firstPhoto = useSignedUrl(both?.first_photo_media_id ?? null);

  const { data: home } = useHomeData();
  const mainSong = songs?.find((s) => s.is_main_song) ?? null;
  const relationshipStart = (home as { couples?: { relationship_start: string | null } } | null)?.couples?.relationship_start ?? null;
  const presentationUrl = useSignedUrl(both?.presentation_media_id ?? null);

  const border = 'border-0 md:border md:border-[#EAE5DC]';
  const shadow = 'shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]';

  return (
    <div className="flex flex-col h-full min-h-0 md:aspect-[3/2]">
      {/* El grid de 2 páginas (izquierda + derecha) */}
      <div className="relative flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-0 overflow-hidden">
        {scene === 'intro' ? (
          <>
            {/* Página izquierda: badges dentro del papel + portadilla centrada */}
            <div className="hidden md:block">
              <BookPage side="left" borderClassName="border-0 md:border md:border-[#EAE5DC]" shadowClassName="shadow-none md:shadow-[0_20px_40px_rgba(44,37,32,0.12),0_4px_12px_rgba(44,37,32,0.06)]" minHeightClassName="h-full">
                <div className="flex flex-col h-full">
                  <BookTabs scene="intro" setScene={setScene} />
                  <div className="flex-1 flex flex-col justify-center items-center text-center px-8 overflow-y-auto pt-10 md:pt-16">
                    <p className="text-[10px] tracking-[0.22em] uppercase text-[#B08D57] mt-4">CAPÍTULO II · LOS PROTAGONISTAS</p>
                    <h2 className="font-display text-2xl lg:text-3xl text-[#2C2520] leading-snug mt-3">Dos personas, dos mundos y una historia que decidieron compartir</h2>
                    <OrnamentalDivider className="my-6" />
                    <p className="text-[#8A7C70] italic text-sm max-w-[320px] leading-relaxed">
                      Antes de recorrer nuestros recuerdos, esta es la esencia de quienes somos por separado y de lo que construimos juntos.
                    </p>
                  </div>
                </div>
              </BookPage>
            </div>
            <div className="hidden md:block">
              <BookPage side="right" borderClassName="border-0 md:border md:border-[#EAE5DC]" minHeightClassName="h-full">
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col justify-center items-center text-center px-8 overflow-y-auto pt-10 md:pt-16">
                    {presentationUrl ? (
                      <div className="relative w-[220px] sm:w-[260px] mx-auto aspect-[3/4] bg-white p-1.5 ring-1 ring-[#B08D57]/30 shadow-sm flex items-center justify-center overflow-hidden mb-6">
                        <img src={presentationUrl} alt="Foto de pareja" className="w-full h-full object-cover object-center" />
                      </div>
                    ) : (
                      <div className="w-48 h-48 rounded-full border-2 border-[#B08D57]/40 bg-white flex items-center justify-center mb-6">
                        <span className="font-serif text-4xl text-[#2C2520]">E & V</span>
                      </div>
                    )}
                    <p className="font-hand text-xl lg:text-2xl text-[#B08D57]">“Creamos un mundo que solo nosotros entendemos”</p>
                    <button onClick={() => setScene('profiles')} className="mt-6 text-xs tracking-[0.18em] uppercase text-[#B08D57] hover:text-[#8A7C70] transition-colors">
                      Explorar nuestras historias →
                    </button>
                  </div>
                </div>
              </BookPage>
            </div>
            <div className="md:hidden">
              <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
                <div className="flex flex-col h-full overflow-x-hidden">
                  <BookTabs scene="intro" setScene={setScene} />
                  <div className="flex-1 flex flex-col justify-center items-center text-center px-4 overflow-y-auto gap-4">
                    <p className="text-[10px] tracking-[0.22em] uppercase text-[#B08D57]">CAPÍTULO II · LOS PROTAGONISTAS</p>
                    <h2 className="font-display text-xl text-[#2C2520] leading-snug">Dos personas, dos mundos y una historia que decidieron compartir</h2>
                    <OrnamentalDivider className="my-4" />
                    {presentationUrl ? (
                      <div className="relative w-[220px] sm:w-[260px] mx-auto aspect-[3/4] bg-white p-1.5 ring-1 ring-[#B08D57]/30 shadow-sm flex items-center justify-center overflow-hidden mb-6">
                        <img src={presentationUrl} alt="Foto de pareja" className="w-full h-full object-cover object-center" />
                      </div>
                    ) : (
                      <div className="w-48 h-48 rounded-full border-2 border-[#B08D57]/40 bg-white flex items-center justify-center mb-6">
                        <span className="font-serif text-4xl text-[#2C2520]">E & V</span>
                      </div>
                    )}
                    <p className="font-hand text-lg text-[#B08D57]">“Creamos un mundo que solo nosotros entendemos”</p>
                    <button onClick={() => setScene('profiles')} className="text-xs tracking-[0.18em] uppercase text-[#B08D57] hover:text-[#8A7C70] transition-colors">
                      Conocer a los protagonistas →
                    </button>
                  </div>
                </div>
              </BookPage>
            </div>
          </>
        ) : scene === 'profiles' ? (
          <>
            <BookPage side="left" borderClassName={border} shadowClassName={shadow}>
              <div className="flex flex-col h-full">
                <BookTabs scene="profiles" setScene={setScene} />
                <div className="flex-1 flex flex-col items-center text-center overflow-y-auto pt-4 md:pt-14 scrollbar-thin">
                  <ProfileCard profile={him} label="Él · El chico de esta historia" />
                </div>
              </div>
            </BookPage>
            <div className="hidden md:block">
              <BookPage side="right" borderClassName={border}>
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col items-center text-center overflow-y-auto pt-4 md:pt-14 scrollbar-thin">
                    <ProfileCard profile={her} label="Ella · La chica de esta historia" />
                  </div>
                </div>
              </BookPage>
            </div>
            <div className="md:hidden">
              <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col items-center text-center overflow-y-auto pt-4 scrollbar-thin">
                    <ProfileCard profile={her} label="Ella · La chica de esta historia" />
                  </div>
                </div>
              </BookPage>
            </div>
          </>
        ) : scene === 'love' ? (
          <>
            <BookPage side="left" borderClassName={border} shadowClassName={shadow}>
              <div className="flex flex-col h-full">
                <BookTabs scene="love" setScene={setScene} />
                <div className="flex-1 flex flex-col items-center text-center overflow-y-auto pt-4 md:pt-14 scrollbar-thin">
                  <LoveNotes notes={him?.things_i_love ?? []} photo={herPortrait} title="Lo que amas de ella" />
                </div>
              </div>
            </BookPage>
            <div className="hidden md:block">
              <BookPage side="right" borderClassName={border}>
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col items-center text-center overflow-y-auto pt-4 md:pt-14 scrollbar-thin">
                    <LoveNotes notes={her?.things_i_love ?? []} photo={himPortrait} title="Lo que ella ama de ti" />
                  </div>
                </div>
              </BookPage>
            </div>
            <div className="md:hidden">
              <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col items-center text-center overflow-y-auto pt-4 scrollbar-thin">
                    <LoveNotes notes={her?.things_i_love ?? []} photo={himPortrait} title="Lo que ella ama de ti" />
                  </div>
                </div>
              </BookPage>
            </div>
          </>
        ) : scene === 'us' ? (
          <>
            <BookPage side="left" borderClassName={border} shadowClassName={shadow}>
              <div className="flex flex-col h-full">
                <BookTabs scene="us" setScene={setScene} />
                <div className="flex-1 flex flex-col items-center gap-5 overflow-y-auto text-center pt-4 md:pt-14 scrollbar-thin">
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Nuestro universo compartido</p>
                  {firstPhoto ? (
                    <figure className="shrink-0 bg-white p-2.5 pb-6 shadow-[0_8px_20px_rgba(44,37,32,0.12)] w-full max-w-[220px] rotate-1 overflow-hidden">
                      <img src={firstPhoto} alt="Nuestra primera foto" className="block w-full aspect-[4/5] object-cover object-center" />
                    </figure>
                  ) : (
                    <div className="shrink-0 w-full max-w-[220px] aspect-[4/5] bg-[#F1EAE0]/70 border border-dashed border-[#B08D57]/50 flex flex-col items-center justify-center gap-1.5 text-[#B08D57] px-3">
                      <span className="text-2xl leading-none" aria-hidden="true">✦</span>
                      <span className="text-[11px] text-[#8A7C70] italic">Sin foto aún</span>
                    </div>
                  )}
                  {both?.couple_nickname && <p className="font-hand text-xl text-[#B08D57]">“{both.couple_nickname}”</p>}
                  {(mainSong || both?.our_song) && (
                    <button
                      type="button"
                      onClick={() => navigate({ search: '?section=music&tab=main' })}
                      aria-label={`Ir a Nuestra banda sonora: ${mainSong?.title ?? both?.our_song}`}
                      className="w-full max-w-[240px] rounded-2xl border border-[#B08D57]/40 bg-[#F1EAE0]/60 px-3 py-2 text-left flex items-center gap-2.5 -mt-3.5 hover:bg-[#F1EAE0]/90 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
                    >
                      {mainSong?.cover_url ? (
                        <img src={mainSong.cover_url} alt="" loading="lazy" decoding="async" className="w-9 h-9 rounded object-cover shrink-0" />
                      ) : (
                        <span className="w-9 h-9 rounded bg-[#B08D57]/15 flex items-center justify-center text-[#B08D57] text-xs shrink-0" aria-hidden="true">▶</span>
                      )}
                      <div className="min-w-0">
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57]">Nuestra canción</p>
                        <p className="font-display text-sm text-[#2C2520] leading-tight truncate">{mainSong?.title ?? both?.our_song}</p>
                        {mainSong?.artist && <p className="text-[11px] text-[#8A7C70] leading-tight truncate">{mainSong.artist}</p>}
                      </div>
                    </button>
                  )}
                  {relationshipStart && (
                    <p className="font-hand text-sm text-[#B08D57] mt-2.5">Juntos desde el {formatRelDate(relationshipStart)}</p>
                  )}
                </div>
              </div>
            </BookPage>
            <div className="hidden md:block">
              <BookPage side="right" borderClassName={border}>
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col justify-center items-center gap-6 overflow-y-auto text-center pt-10 md:pt-16">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Lo que solo nosotros entendemos</p>
                    <p className="text-[#8A7C70] italic text-sm max-w-[240px]">Esos pequeños códigos, gustos y costumbres que nos hacen ser nosotros</p>
                    <OrnamentalDivider className="my-2" />
                    <dl className="grid grid-cols-1 gap-7 w-full max-w-[240px]">
                      {([
                        ['Comida favorita', both?.our_food, Utensils],
                        ['Bromas internas', both?.inside_jokes, MessageSquare],
                        ['Pequeñas costumbres', both?.shared_habits, Heart],
                        ['Solo nosotros', both?.only_us, Star],
                      ] as [string, string | null, React.ComponentType<{ className?: string }>][]).filter(([, v]) => v).map(([k, v, Icon]) => (
                        <div key={k} className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <Icon className="text-[#B08D57]/60" />
                            <dt className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57]">{k}</dt>
                          </div>
                          <dd className="text-sm text-[#2C2520]">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-auto pt-4 flex flex-col items-center gap-2">
                      <OrnamentalDivider />
                      <p className="font-hand text-sm text-[#B08D57]">Y todo lo que aún nos falta descubrir juntos…</p>
                    </div>
                  </div>
                </div>
              </BookPage>
            </div>
            <div className="md:hidden">
              <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col justify-center items-center gap-6 overflow-y-auto text-center pt-10 md:pt-16">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Lo que solo nosotros entendemos</p>
                    <p className="text-[#8A7C70] italic text-sm max-w-[240px]">Esos pequeños códigos, gustos y costumbres que nos hacen ser nosotros</p>
                    <OrnamentalDivider className="my-2" />
                    <dl className="grid grid-cols-1 gap-7 w-full max-w-[240px]">
                      {([
                        ['Comida favorita', both?.our_food, Utensils],
                        ['Bromas internas', both?.inside_jokes, MessageSquare],
                        ['Pequeñas costumbres', both?.shared_habits, Heart],
                        ['Solo nosotros', both?.only_us, Star],
                      ] as [string, string | null, React.ComponentType<{ className?: string }>][]).filter(([, v]) => v).map(([k, v, Icon]) => (
                        <div key={k} className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <Icon className="text-[#B08D57]/60" />
                            <dt className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57]">{k}</dt>
                          </div>
                          <dd className="text-sm text-[#2C2520]">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-auto pt-4 flex flex-col items-center gap-2">
                      <OrnamentalDivider />
                      <p className="font-hand text-sm text-[#B08D57]">Y todo lo que aún nos falta descubrir juntos…</p>
                    </div>
                  </div>
                </div>
              </BookPage>
            </div>
          </>
        ) : (
          <>
            <BookPage side="left" borderClassName={border} shadowClassName={shadow}>
              <div className="flex flex-col h-full">
                <BookTabs scene="game" setScene={setScene} />
                <div className="flex-1 flex flex-col items-center gap-2 overflow-y-auto pt-4 md:pt-14 scrollbar-thin">
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57] shrink-0">¿Quién es más probable que...?</p>
                  <ul className="w-full max-w-md space-y-1">
                    {QUIZ_QUESTIONS.map((q) => {
                      const a = him?.quiz_answers?.[q.id] ?? null;
                      const b = her?.quiz_answers?.[q.id] ?? null;
                      const match = a && b && a === b;
                      return (
                        <li key={q.id} className="flex items-center justify-between gap-2 text-xs sm:text-sm border-b border-[#EAE5DC]/50 py-2">
                          <span className="text-[#5C534A]">{q.label}</span>
                          <span className="w-[96px] flex items-center justify-between gap-2 shrink-0">
                            <span className={`w-10 h-7 rounded-full flex items-center justify-center text-[10px] border ${a ? 'border-[#B08D57] text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70]'}`}>
                              {a === 'HIM' ? 'Él' : a === 'HER' ? 'Ella' : 'E'}
                            </span>
                            <span className={`w-10 h-7 rounded-full flex items-center justify-center text-[10px] border ${b ? 'border-[#B08D57] text-[#2C2520]' : 'border-[#EAE5DC] text-[#8A7C70]'}`}>
                              {b === 'HIM' ? 'Él' : b === 'HER' ? 'Ella' : 'V'}
                            </span>
                            {match && <span className="text-[#B08D57] text-xs">✦</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <OrnamentalDivider className="my-2 shrink-0" />
                  <p className="text-[9px] text-[#8A7C70] shrink-0 pb-1">Él = voto de él · Ella = voto de ella · ✦ coincidencia</p>
                </div>
              </div>
            </BookPage>
            <div className="hidden md:block">
              <BookPage side="right" borderClassName={border}>
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col justify-center items-center gap-16 overflow-y-auto text-center pt-10 md:pt-16">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Lo que veo en ti</p>
                    <div className="my-auto flex flex-col gap-14">
                      {([him, her] as (ProtagonistProfile | null)[]).map((p, i) => {
                        const items = seeItems(p?.what_i_see_in_you ?? null);
                        return (
                          <div key={i} className="text-center">
                            <OrnamentalDivider />
                            {items.length > 0 ? (
                              <div className="space-y-1.5 mt-2">
                                {items.map((s) => (
                                  <p key={s} className="text-[15px] leading-[1.85] text-[#2C2520] italic">
                                    {s}
                                  </p>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[#8A7C70] italic text-sm mt-2">Aún no hay mensaje.</p>
                            )}
                            <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mt-1">{i === 0 ? 'Él' : 'Ella'}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </BookPage>
            </div>
            <div className="md:hidden">
              <BookPage side="right" borderClassName="border-0" shadowClassName="shadow-none">
                <div className="flex flex-col h-full">
                  <div className="flex-1 flex flex-col justify-center items-center gap-16 overflow-y-auto text-center pt-10 md:pt-16">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[#B08D57]">Lo que veo en ti</p>
                    <div className="my-auto flex flex-col gap-14">
                      {([him, her] as (ProtagonistProfile | null)[]).map((p, i) => {
                        const items = seeItems(p?.what_i_see_in_you ?? null);
                        return (
                          <div key={i} className="text-center">
                            <OrnamentalDivider />
                            {items.length > 0 ? (
                              <div className="space-y-1.5 mt-2">
                                {items.map((s) => (
                                  <p key={s} className="text-[15px] leading-[1.85] text-[#2C2520] italic">
                                    {s}
                                  </p>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[#8A7C70] italic text-sm mt-2">Aún no hay mensaje.</p>
                            )}
                            <p className="text-[9px] tracking-[0.2em] uppercase text-[#B08D57] mt-1">{i === 0 ? 'Él' : 'Ella'}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </BookPage>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
