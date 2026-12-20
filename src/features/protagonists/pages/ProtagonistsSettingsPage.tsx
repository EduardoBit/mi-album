import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useSongs } from '@/features/music/hooks/useSongs';
import { Link } from 'react-router';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { QUIZ_QUESTIONS } from '@/features/protagonists/types/protagonist.types';
import type { ProfileRole, QuizAnswers } from '@/features/protagonists/types/protagonist.types';
import { uploadMedia, getSignedUrl, deleteMediaAssetSafely } from '@/features/memories/services/media.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { findMyProfile } from '@/features/protagonists/services/protagonists.service';
import { PageContainer } from '@/components/layout/PageContainer';

type FormState = {
  name: string;
  nickname: string;
  birthday: string;
  personality: string;
  likes: string;
  dislikes: string;
  catchphrase: string;
  unique_trait: string;
  things_i_love: string;
  what_i_see_in_you: string;
  quiz_answers: QuizAnswers;
  couple_nickname: string;
  our_song: string;
  our_food: string;
  inside_jokes: string;
  shared_habits: string;
  only_us: string;
};

const EMPTY: FormState = {
  name: '', nickname: '', birthday: '', personality: '', likes: '', dislikes: '',
  catchphrase: '', unique_trait: '', things_i_love: '', what_i_see_in_you: '',
  quiz_answers: {}, couple_nickname: '', our_song: '', our_food: '', inside_jokes: '',
  shared_habits: '', only_us: '',
};

const ROLE_LABELS: Record<ProfileRole, string> = {
  HIM: 'Él',
  HER: 'Ella',
  BOTH: 'Nosotros',
};

const FIELD_LABELS: Record<string, string> = {
  name: 'NOMBRE',
  nickname: 'APODO',
  birthday: 'CUMPLEAÑOS',
  personality: 'CÓMO ES',
  likes: 'QUÉ LE HACE FELIZ',
  dislikes: 'QUÉ NO LE GUSTA',
  catchphrase: 'FRASE TÍPICA',
  unique_trait: 'LO QUE LO/LA HACE ÚNICO',
  things_i_love: 'COSAS QUE AMO DE ÉL/ELLA',
  what_i_see_in_you: 'LO QUE VEO EN TI',
  couple_nickname: 'NUESTRO APODO',
  our_song: 'CANCIÓN (TEXTO ALTERNATIVO)',
  our_food: 'COMIDA FAVORITA',
  inside_jokes: 'BROMAS INTERNAS',
  shared_habits: 'PEQUEÑAS COSTUMBRES',
  only_us: 'ALGO QUE SOLO NOSOTROS',
};

const TEXTAREA_FIELDS: Set<string> = new Set([
  'personality', 'likes', 'dislikes', 'catchphrase', 'unique_trait',
  'things_i_love', 'what_i_see_in_you', 'couple_nickname', 'our_song',
  'our_food', 'inside_jokes', 'shared_habits', 'only_us',
]);

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {FIELD_LABELS[k] || k}
    </p>
  );
}

function CoverPreview({
  coverUrl,
  onRemove,
  onSelect,
  onUpload,
  uploading,
  file,
  fileInputRef,
  inputId,
  label,
}: {
  coverUrl: string | null;
  onRemove: () => void;
  onSelect: (file: File | null) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  uploading: boolean;
  file: File | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  inputId: string;
  label: string;
}) {
  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { toast.error('Formato no permitido. Usa JPG, PNG o WebP.'); return; }
    if (f.size > 15 * 1024 * 1024) { toast.error('La imagen supera los 15 MB.'); return; }
    onSelect(f);
  };

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <div className="relative w-20 h-20 rounded-full border border-primary/60 overflow-hidden bg-[#F7F1E9]">
        {coverUrl ? (
          <img src={coverUrl} alt="Foto" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] text-muted">
            Sin {label.toLowerCase()}
          </div>
        )}
        {file && (
          <button
            onClick={onRemove}
            className="absolute top-1 right-1 rounded-full bg-black/50 text-white px-1.5 py-0.5 text-xs hover:bg-black/70 transition-colors"
            aria-label="Quitar fotografía"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        )}
      </div>
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => { handleSelectFile(e); onUpload(e); }}
        disabled={uploading}
        className="hidden"
      />
      <label
        htmlFor={inputId}
        className={`flex items-center gap-2 rounded-lg border border-primary/60 bg-surface px-4 py-3 text-sm font-medium text-text cursor-pointer transition-colors hover:bg-primary/20 ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><polyline points="13 2 13 9 20 9" /></svg>
        {file ? 'Cambiar imagen' : `Subir ${label}`}
      </label>
      {file && (
        <button
          onClick={() => { fileInputRef.current!.value = ''; onSelect(null); }}
          disabled={uploading}
          className="rounded-lg border border-primary/60 py-2 px-3 text-sm font-medium disabled:opacity-60"
        >
          Cancelar
        </button>
      )}
    </div>
  );
}

export function ProtagonistsSettingsPage() {
  const { data: profiles, coupleId, save } = useProtagonists();
  const { data: songs } = useSongs();
  const mainSong = songs?.find((s) => s.is_main_song) ?? null;
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<ProfileRole>('HIM');
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);

  // Cover state per file input
  const [portraitFile, setPortraitFile] = useState<File | null>(null);
  const [portraitUploading, setPortraitUploading] = useState(false);

  const [firstPhotoFile, setFirstPhotoFile] = useState<File | null>(null);
  const [firstPhotoUploading, setFirstPhotoUploading] = useState(false);

  const [presentationFile, setPresentationFile] = useState<File | null>(null);
  const [presentationUploading, setPresentationUploading] = useState(false);

  // Resolved cover URLs per role
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});

  // Refs (unconditional, top level)
  const portraitRef = useRef<HTMLInputElement>(null);
  const firstPhotoRef = useRef<HTMLInputElement>(null);
  const presentationPhotoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profiles) return;
    const mine = findMyProfile(profiles, user?.id);
    if (mine) setActiveTab(mine.role);
  }, [profiles, user?.id]);

  useEffect(() => {
    const p = profiles?.find((x) => x.role === activeTab);
    const b = profiles?.find((x) => x.role === 'BOTH');
    setForm({
      name: p?.name ?? '',
      nickname: p?.nickname ?? '',
      birthday: p?.birthday ?? '',
      personality: p?.personality ?? '',
      likes: p?.likes ?? '',
      dislikes: p?.dislikes ?? '',
      catchphrase: p?.catchphrase ?? '',
      unique_trait: p?.unique_trait ?? '',
      things_i_love: (p?.things_i_love ?? []).join('\n'),
      what_i_see_in_you: p?.what_i_see_in_you ?? '',
      quiz_answers: p?.quiz_answers ?? {},
      couple_nickname: b?.couple_nickname ?? '',
      our_song: b?.our_song ?? '',
      our_food: b?.our_food ?? '',
      inside_jokes: b?.inside_jokes ?? '',
      shared_habits: b?.shared_habits ?? '',
      only_us: b?.only_us ?? '',
    });
  }, [profiles, activeTab]);

  // Resolve cover URLs lazily when role changes
  useEffect(() => {
    if (!profiles) return;
    const p = profiles?.find((x) => x.role === activeTab);
    const b = profiles?.find((x) => x.role === 'BOTH');

    const keys: Record<string, string | null> = {};
    if (activeTab !== 'BOTH') keys.portrait = p?.portrait_media_id ?? null;
    if (activeTab === 'BOTH') {
      keys.firstPhoto = b?.first_photo_media_id ?? null;
      keys.presentation = b?.presentation_media_id ?? null;
    }

    const loadPromises: Array<Promise<void>> = [];
    const nextUrls: Record<string, string> = {};

    const load = (key: string, mediaId: string | null) => {
      if (!mediaId) return;
      loadPromises.push(
        (async () => {
          const supabase = getSupabaseClient();
          const { data: media } = await supabase
            .from('media_assets')
            .select('storage_path')
            .eq('id', mediaId)
            .maybeSingle();
          if (!media?.storage_path) return;
          const url = await getSignedUrl(media.storage_path).catch(() => null);
          if (url) nextUrls[key] = url;
        })()
      );
    };

    if (keys.portrait) load('portrait', keys.portrait);
    if (keys.firstPhoto) load('firstPhoto', keys.firstPhoto);
    if (keys.presentation) load('presentation', keys.presentation);

    Promise.all(loadPromises).then(() => {
      setCoverUrls((prev) => ({ ...prev, ...nextUrls }));
    });
  }, [profiles, activeTab]);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !coupleId || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('Máximo 15 MB'); return; }
    setPortraitFile(file);
    setPortraitUploading(true);
    let created: { id: string } | null = null;
    try {
      const asset = await uploadMedia({ coupleId, memoryId: null, file, userId: user.id });
      created = asset;
      const previous = activeTab === 'BOTH'
        ? null
        : profiles?.find((p) => p.role === activeTab)?.portrait_media_id ?? null;
      await save.mutateAsync({ role: activeTab, userId: user.id, input: { portrait_media_id: asset.id } });
      if (previous) {
        try {
          await deleteMediaAssetSafely(previous);
        } catch (err) {
          if (!(err instanceof Error && err.message.includes('todavía está en uso'))) {
            console.warn('No se pudo limpiar el retrato anterior:', err);
          }
        }
      }
      toast.success('Retrato actualizado');
    } catch (err) {
      if (created) {
        try { await deleteMediaAssetSafely(created.id); } catch { /* best effort */ }
      }
      toast.error(err instanceof Error ? err.message : 'Error al subir');
    } finally {
      setPortraitUploading(false);
    }
  };

  const handleFirstPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !coupleId || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('Máximo 15 MB'); return; }
    setFirstPhotoFile(file);
    setFirstPhotoUploading(true);
    let created: { id: string } | null = null;
    try {
      const asset = await uploadMedia({ coupleId, memoryId: null, file, userId: user.id });
      created = asset;
      const previous = profiles?.find((p) => p.role === 'BOTH')?.first_photo_media_id ?? null;
      await save.mutateAsync({ role: 'BOTH', userId: user.id, input: { first_photo_media_id: asset.id } });
      if (previous) {
        try {
          await deleteMediaAssetSafely(previous);
        } catch (err) {
          if (!(err instanceof Error && err.message.includes('todavía está en uso'))) {
            console.warn('No se pudo limpiar la foto anterior:', err);
          }
        }
      }
      toast.success('Foto actualizada');
    } catch (err) {
      if (created) {
        try { await deleteMediaAssetSafely(created.id); } catch { /* best effort */ }
      }
      toast.error(err instanceof Error ? err.message : 'Error al subir');
    } finally {
      setFirstPhotoUploading(false);
    }
  };

  const handlePresentationUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !coupleId || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('Máximo 15 MB'); return; }
    setPresentationFile(file);
    setPresentationUploading(true);
    let created: { id: string } | null = null;
    try {
      const asset = await uploadMedia({ coupleId, memoryId: null, file, userId: user.id });
      created = asset;
      const previous = profiles?.find((p) => p.role === 'BOTH')?.presentation_media_id ?? null;
      await save.mutateAsync({ role: 'BOTH', userId: user.id, input: { presentation_media_id: asset.id } });
      if (previous) {
        try {
          await deleteMediaAssetSafely(previous);
        } catch (err) {
          if (!(err instanceof Error && err.message.includes('todavía está en uso'))) {
            console.warn('No se pudo limpiar la foto de presentación anterior:', err);
          }
        }
      }
      toast.success('Foto de presentación actualizada');
    } catch (err) {
      if (created) {
        try { await deleteMediaAssetSafely(created.id); } catch { /* best effort */ }
      }
      toast.error(err instanceof Error ? err.message : 'Error al subir');
    } finally {
      setPresentationUploading(false);
    }
  };

  const handleSave = async () => {
    if (!coupleId || !user || saving) return;
    setSaving(true);
    try {
      const things = form.things_i_love.split('\n').map((s) => s.trim()).filter(Boolean);
      await save.mutateAsync({
        role: activeTab,
        userId: user.id,
        input: {
          name: form.name.trim() || null,
          nickname: form.nickname.trim() || null,
          birthday: form.birthday || null,
          personality: form.personality.trim() || null,
          likes: form.likes.trim() || null,
          dislikes: form.dislikes.trim() || null,
          catchphrase: form.catchphrase.trim() || null,
          unique_trait: form.unique_trait.trim() || null,
          things_i_love: things,
          what_i_see_in_you: form.what_i_see_in_you.trim() || null,
          quiz_answers: form.quiz_answers,
        },
      });
      if (activeTab === 'BOTH') {
        await save.mutateAsync({
          role: 'BOTH',
          userId: user.id,
          input: {
            couple_nickname: form.couple_nickname.trim() || null,
            our_song: form.our_song.trim() || null,
            our_food: form.our_food.trim() || null,
            inside_jokes: form.inside_jokes.trim() || null,
            shared_habits: form.shared_habits.trim() || null,
            only_us: form.only_us.trim() || null,
          },
        });
      }
      toast.success('Perfil guardado');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-display text-2xl font-semibold text-text">Los protagonistas</h1>
        </div>

        {/* Pestañas segmento */}
        <div className="flex gap-1 rounded-xl border border-primary/60 bg-background p-1">
          {['HER', 'HIM', 'BOTH'].map((r) => {
          return (
            <button
              key={r}
              onClick={() => setActiveTab(r as ProfileRole)}
              className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${
                activeTab === r
                  ? 'bg-[#B08D57] text-[#FAF8F5] shadow-sm'
                  : 'text-[#6E6255] hover:bg-[#F3EFE9]'
              }`}
            >
              {ROLE_LABELS[r as ProfileRole]}
            </button>
          );
        })}
        </div>

        {/* Retrato (solo para Ella/Él) */}
        {activeTab !== 'BOTH' && (
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <CoverPreview
                coverUrl={coverUrls.portrait ?? null}
                onRemove={() => { setPortraitFile(null); }}
                onSelect={setPortraitFile}
                onUpload={handlePortraitUpload}
                uploading={portraitUploading}
                file={portraitFile}
                fileInputRef={portraitRef}
                inputId="protagonist-portrait-file"
                label="Retrato"
              />
            </div>
          </div>
        )}

        {/* Perfil individual */}
        {activeTab !== 'BOTH' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field k="name" form={form} set={set} />
            <Field k="nickname" form={form} set={set} />
            <Field k="birthday" type="date" form={form} set={set} />
            <Field k="personality" form={form} set={set} />
            <Field k="likes" form={form} set={set} />
            <Field k="dislikes" form={form} set={set} />
            <Field k="catchphrase" form={form} set={set} />
            <Field k="unique_trait" form={form} set={set} />
            <Field k="things_i_love" rows={4} form={form} set={set} />
            <Field k="what_i_see_in_you" rows={3} form={form} set={set} />
          </div>
        )}

        {/* Quiz */}
        {activeTab !== 'BOTH' && (
          <div className="border border-primary/50 rounded-2xl p-5 bg-[#FAF7F2]">
            <h2 className="font-display text-lg font-semibold text-[#3D352E] mb-4">¿Quién es más probable que…?</h2>
            <div className="space-y-3">
              {QUIZ_QUESTIONS.map((q) => (
                <div key={q.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-[#6E6255]">{q.label}</span>
                  <div className="flex gap-1">
                    {['HIM', 'HER'].map((vr) => {
                      return (
                        <button
                          key={vr}
                          onClick={() => setForm((f) => ({ ...f, quiz_answers: { ...f.quiz_answers, [q.id]: vr as 'HIM' | 'HER' } }))}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-medium transition-colors ${
                            form.quiz_answers[q.id] === vr
                              ? 'bg-[#B08D57] text-[#FAF8F5]'
                              : 'border border-primary/60 bg-background text-[#6E6255] hover:bg-[#F3EFE9]'
                          }`}
                        >
                          {ROLE_LABELS[vr as ProfileRole]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nuestro universo compartido */}
        {activeTab === 'BOTH' && (
          <div className="space-y-4 border-t border-primary/40 pt-6">
            <h2 className="font-display text-lg font-semibold text-[#3D352E]">Nuestro universo compartido</h2>

            <div className="flex items-center gap-4">
              <div className="flex-1">
                <CoverPreview
                  coverUrl={coverUrls.firstPhoto ?? null}
                  onRemove={() => { setFirstPhotoFile(null); }}
                  onSelect={setFirstPhotoFile}
                  onUpload={handleFirstPhotoUpload}
                  uploading={firstPhotoUploading}
                  file={firstPhotoFile}
                  fileInputRef={firstPhotoRef}
                  inputId="protagonist-first-photo-file"
                  label="Primera foto juntos"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1">
                <CoverPreview
                  coverUrl={coverUrls.presentation ?? null}
                  onRemove={() => { setPresentationFile(null); }}
                  onSelect={setPresentationFile}
                  onUpload={handlePresentationUpload}
                  uploading={presentationUploading}
                  file={presentationFile}
                  fileInputRef={presentationPhotoRef}
                  inputId="protagonist-presentation-file"
                  label="Foto de presentación"
                />
              </div>
            </div>

            <Field k="couple_nickname" form={form} set={set} />
            <div className="space-y-2">
              <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-2">CANCIÓN PRINCIPAL</p>
              {mainSong ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-primary/40 bg-background px-3 py-2">
                  {mainSong.cover_url ? (
                    <img src={mainSong.cover_url} alt="" loading="lazy" decoding="async" className="w-9 h-9 rounded object-cover shrink-0" />
                  ) : (
                    <span className="w-9 h-9 rounded bg-primary/20 flex items-center justify-center text-secondary text-xs shrink-0" aria-hidden="true">▶</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm text-text leading-tight truncate">{mainSong.title}</p>
                    {mainSong.artist && <p className="text-[11px] text-muted leading-tight truncate">{mainSong.artist}</p>}
                  </div>
                  <span className="text-[9px] tracking-[0.16em] uppercase text-secondary shrink-0">Principal ✦</span>
                </div>
              ) : (
                <p className="text-[11px] text-muted">Aún no hay canción principal marcada en Nuestra Banda Sonora; se usará el texto alternativo de abajo.</p>
              )}
              <Field k="our_song" form={form} set={set} />
              <p className="text-[11px] text-muted">
                La píldora de Nosotros lee tu canción principal del Capítulo VII; este texto solo se usa como respaldo si la quitan.{' '}
                <Link to="/app/book?section=music&tab=main" className="text-secondary underline underline-offset-2">Abrir Nuestra Banda Sonora</Link>
              </p>
            </div>
            <Field k="our_food" form={form} set={set} />
            <Field k="inside_jokes" form={form} set={set} />
            <Field k="shared_habits" form={form} set={set} />
            <Field k="only_us" form={form} set={set} />
          </div>
        )}

        {/* Botón Guardar al final */}
        <div className="bg-[#FAF7F2]/95 backdrop-blur-sm border-t border-[#EAE3D8] py-3 px-4 flex gap-3 justify-center w-full">
          <button
            type="button"
            onClick={() => {
              const p = profiles?.find((x) => x.role === activeTab);
              const b = profiles?.find((x) => x.role === 'BOTH');
              setForm({
                name: p?.name ?? '',
                nickname: p?.nickname ?? '',
                birthday: p?.birthday ?? '',
                personality: p?.personality ?? '',
                likes: p?.likes ?? '',
                dislikes: p?.dislikes ?? '',
                catchphrase: p?.catchphrase ?? '',
                unique_trait: p?.unique_trait ?? '',
                things_i_love: (p?.things_i_love ?? []).join('\n'),
                what_i_see_in_you: p?.what_i_see_in_you ?? '',
                quiz_answers: p?.quiz_answers ?? {},
                couple_nickname: b?.couple_nickname ?? '',
                our_song: b?.our_song ?? '',
                our_food: b?.our_food ?? '',
                inside_jokes: b?.inside_jokes ?? '',
                shared_habits: b?.shared_habits ?? '',
                only_us: b?.only_us ?? '',
              });
            }}
            disabled={saving}
            className="flex-1 rounded-lg border border-primary/60 py-3 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors disabled:opacity-60"
          >
            Resetear
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-3 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </PageContainer>
  );
}

function Field({
  k,
  type,
  rows,
  form,
  set,
}: {
  k: keyof FormState;
  type?: string;
  rows?: number;
  form: FormState;
  set: (k: keyof FormState, v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label k={k} />
      {TEXTAREA_FIELDS.has(k) ? (
        <textarea
          value={(form as unknown as Record<string, string>)[k]}
          onChange={(e) => set(k, e.target.value)}
          rows={rows ?? 2}
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]"
        />
      ) : type === 'date' ? (
        <input
          type="date"
          value={(form as unknown as Record<string, string>)[k]}
          onChange={(e) => set(k, e.target.value)}
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
      ) : (
        <input
          value={(form as unknown as Record<string, string>)[k]}
          onChange={(e) => set(k, e.target.value)}
          className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background"
        />
      )}
    </div>
  );
}
