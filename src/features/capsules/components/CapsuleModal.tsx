import { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/hooks/useAuth';

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}

type CapsuleModalProps = {
  initial: { id: string; title: string; content: string; available_at: string } | null;
  coupleId: string | null;
  onDone: () => void;
};

export function CapsuleModal({ initial, coupleId, onDone }: CapsuleModalProps) {
  const { user } = useAuth();

  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [availableAt, setAvailableAt] = useState(initial?.available_at ?? '');

  const inputClass = 'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background';
  const textareaClass =
    'w-full min-w-0 rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]';

  const addMonths = (months: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    d.setHours(10, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    setAvailableAt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  };

  const addYears = (years: number) => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + years);
    d.setHours(10, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    setAvailableAt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleId || !user || !title.trim() || !content.trim() || !availableAt) return;
    setSaving(true);
    try {
      const supabase = (await import('@/lib/supabase/client')).getSupabaseClient();
      if (initial) {
        const { error } = await supabase.from('time_capsules').update({ title: title.trim(), content: content.trim(), available_at: availableAt }).eq('id', initial.id);
        if (error) throw error;
        toast.success('Cápsula actualizada');
      } else {
        const { error } = await supabase.from('time_capsules').insert({ couple_id: coupleId, author_id: user.id, title: title.trim(), content: content.trim(), available_at: availableAt });
        if (error) throw error;
        toast.success('Cápsula sellada');
      }
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-[#FAF7F2] border border-[#EAE3D8] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent] shadow-xl pb-8">
        <div className="p-6 border-b border-[#EAE3D8] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#3D352E]">
            {initial ? 'Editar cápsula' : 'Nueva cápsula'}
          </h2>
          <button
            onClick={onDone}
            className="text-[#A89A89] hover:text-[#3D352E] p-2 rounded-md hover:bg-[#EFE9DF]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1">
            <Label k="TÍTULO" />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Para nuestro décimo aniversario"
              required
              className={`${inputClass} font-display text-lg`}
            />
          </div>
          <div className="space-y-1">
            <Label k="CONTENIDO SECRETO" />
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              placeholder="El mensaje que quieren descubrir en el futuro…"
              required
              className={textareaClass}
            />
          </div>
          <div className="space-y-2">
            <div className="space-y-1">
              <Label k="FECHA DE APERTURA" />
              <input
                type="datetime-local"
                value={availableAt}
                onChange={(e) => setAvailableAt(e.target.value)}
                required
                className={inputClass}
              />
              <p className="text-[10px] text-muted mt-1">Se mantendrá sellada hasta ese día.</p>
            </div>
            <div className="flex flex-wrap gap-2 mt-1">
              <button type="button" onClick={() => addMonths(1)} className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors">
                En 1 mes
              </button>
              <button type="button" onClick={() => addMonths(6)} className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors">
                En 6 meses
              </button>
              <button type="button" onClick={() => addYears(1)} className="rounded-full border border-primary/60 px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors">
                En 1 año
              </button>
            </div>
          </div>
          <div className="flex gap-3 pt-4 border-t border-[#EAE3D8]">
            <button
              type="button"
              onClick={onDone}
              className="flex-1 rounded-lg border border-primary/60 py-2.5 text-sm font-medium text-[#6E6255] hover:bg-[#F3EFE9] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim() || !content.trim() || !availableAt}
              className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2.5 text-sm font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Sellando…' : initial ? 'Guardar cambios' : 'Sellar cápsula'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
