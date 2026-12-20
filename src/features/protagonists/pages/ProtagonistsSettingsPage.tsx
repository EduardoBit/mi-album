import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useProtagonists } from '@/features/protagonists/hooks/useProtagonists';
import { useSongs } from '@/features/music/hooks/useSongs';
import { Link } from 'react-router';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { QUIZ_QUESTIONS } from '@/features/protagonists/types/protagonist.types';
import type { ProfileRole, QuizAnswers } from '@/features/protagonists/types/protagonist.types';
import { uploadMedia } from '@/features/memories/services/media.service';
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

export function ProtagonistsSettingsPage() {
  const { data: profiles, coupleId, save } = useProtagonists();
  const { data: songs } = useSongs();
  const mainSong = songs?.find((s) => s.is_main_song) ?? null;
  const { user } = useAuth();
  const [role, setRole] = useState<ProfileRole>('HIM');
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const firstPhotoRef = useRef<HTMLInputElement | null>(null);
  const presentationPhotoRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!profiles) return;
    const mine = findMyProfile(profiles, user?.id);
    if (mine) setRole(mine.role);
  }, [profiles, user?.id]);

  useEffect(() => {
    const p = profiles?.find((x) => x.role === role);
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
  }, [profiles, role]);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handlePortrait = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !coupleId || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('Máximo 15 MB'); return; }
    setSaving(true);
    try {
      const asset = await uploadMedia({ coupleId, memoryId: null, file, userId: user.id });
      await save.mutateAsync({ role, userId: user.id, input: { portrait_media_id: asset.id } });
      toast.success('Retrato actualizado');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al subir');
    } finally {
      setSaving(false);
    }
  };

  const handleFirstPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !coupleId || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('Máximo 15 MB'); return; }
    setSaving(true);
    try {
      const asset = await uploadMedia({ coupleId, memoryId: null, file, userId: user.id });
      await save.mutateAsync({ role: 'BOTH', userId: user.id, input: { first_photo_media_id: asset.id } });
      toast.success('Foto actualizada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al subir');
    } finally {
      setSaving(false);
    }
  };

  const handlePresentationPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !coupleId || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Formato no permitido'); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error('Máximo 15 MB'); return; }
    setSaving(true);
    try {
      const asset = await uploadMedia({ coupleId, memoryId: null, file, userId: user.id });
      await save.mutateAsync({ role: 'BOTH', userId: user.id, input: { presentation_media_id: asset.id } });
      toast.success('Foto de presentación actualizada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al subir');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!coupleId || !user || saving) return;
    setSaving(true);
    try {
      const things = form.things_i_love.split('\n').map((s) => s.trim()).filter(Boolean);
      await save.mutateAsync({
        role,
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
      toast.success('Perfil guardado');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full rounded-lg border border-primary/60 px-3 py-2 bg-background';

  return (
    <PageContainer>
      <div className="max-w-md mx-auto space-y-5">
        <h1 className="font-display text-2xl font-semibold text-text">Los protagonistas</h1>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted">Edito como:</span>
          <select value={role} onChange={(e) => setRole(e.target.value as ProfileRole)} className={input}>
            <option value="HIM">Él</option>
            <option value="HER">Ella</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-muted">Retrato</label>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePortrait} className="hidden" />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={saving} className="rounded-lg border border-primary/60 px-3 py-2 text-sm disabled:opacity-60">
            Subir retrato
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nombre o apodo" className={input} />
          <input value={form.nickname} onChange={(e) => set('nickname', e.target.value)} placeholder="Apodo cariñoso" className={input} />
          <input type="date" value={form.birthday} onChange={(e) => set('birthday', e.target.value)} className={input} />
          <textarea value={form.personality} onChange={(e) => set('personality', e.target.value)} placeholder="Personalidad" className={input} />
          <input value={form.likes} onChange={(e) => set('likes', e.target.value)} placeholder="Le gusta" className={input} />
          <input value={form.dislikes} onChange={(e) => set('dislikes', e.target.value)} placeholder="No le gusta" className={input} />
          <input value={form.catchphrase} onChange={(e) => set('catchphrase', e.target.value)} placeholder="Su frase típica" className={input} />
          <input value={form.unique_trait} onChange={(e) => set('unique_trait', e.target.value)} placeholder="Lo que lo/la hace único" className={input} />
          <textarea value={form.things_i_love} onChange={(e) => set('things_i_love', e.target.value)} placeholder="Cosas que amas de la otra persona (una por línea)" rows={4} className={input} />
          <textarea value={form.what_i_see_in_you} onChange={(e) => set('what_i_see_in_you', e.target.value)} placeholder="Lo que veo en ti" rows={3} className={input} />
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-text">¿Quién es más probable que...?</h2>
          {QUIZ_QUESTIONS.map((q) => (
            <div key={q.id} className="flex items-center justify-between gap-2">
              <span className="text-sm text-secondary">{q.label}</span>
              <select
                value={form.quiz_answers[q.id] ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, quiz_answers: { ...f.quiz_answers, [q.id]: e.target.value as 'HIM' | 'HER' } }))}
                className="rounded-lg border border-primary/60 px-2 py-1 bg-background text-sm"
              >
                <option value="">—</option>
                <option value="HIM">Él</option>
                <option value="HER">Ella</option>
              </select>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t border-primary/40 pt-4">
          <h2 className="font-display text-lg font-semibold text-text">Nuestro universo compartido</h2>
          <input value={form.couple_nickname} onChange={(e) => set('couple_nickname', e.target.value)} placeholder="Nuestro apodo como pareja" className={input} />
          <div className="space-y-1.5">
            <label className="text-xs text-muted">Nuestra canción</label>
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
            <input value={form.our_song} onChange={(e) => set('our_song', e.target.value)} placeholder="Nuestra canción (texto alternativo)" className={input} />
            <p className="text-[11px] text-muted">
              La píldora de Nosotros lee tu canción principal del Capítulo VII; este texto solo se usa como respaldo si la quitan.{' '}
              <Link to="/app/book?section=music&tab=main" className="text-secondary underline underline-offset-2">Abrir Nuestra Banda Sonora</Link>
            </p>
          </div>
          <input value={form.our_food} onChange={(e) => set('our_food', e.target.value)} placeholder="Comida favorita" className={input} />
          <input value={form.inside_jokes} onChange={(e) => set('inside_jokes', e.target.value)} placeholder="Bromas internas" className={input} />
          <input value={form.shared_habits} onChange={(e) => set('shared_habits', e.target.value)} placeholder="Pequeñas costumbres" className={input} />
          <input value={form.only_us} onChange={(e) => set('only_us', e.target.value)} placeholder="Algo que solo nosotros entendemos" className={input} />
          <div className="space-y-2">
            <label className="text-xs text-muted">Primera foto juntos</label>
            <input ref={firstPhotoRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFirstPhoto} className="hidden" />
            <button type="button" onClick={() => firstPhotoRef.current?.click()} disabled={saving} className="rounded-lg border border-primary/60 px-3 py-2 text-sm disabled:opacity-60">
              Subir foto
            </button>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted">Foto de presentación de la etapa</label>
            <input ref={presentationPhotoRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePresentationPhoto} className="hidden" />
            <button type="button" onClick={() => presentationPhotoRef.current?.click()} disabled={saving} className="rounded-lg border border-primary/60 px-3 py-2 text-sm disabled:opacity-60">
              Subir foto
            </button>
          </div>
        </div>

        <button onClick={handleSave} disabled={saving} className="w-full rounded-lg bg-secondary text-surface py-2 font-medium disabled:opacity-60">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </PageContainer>
  );
}