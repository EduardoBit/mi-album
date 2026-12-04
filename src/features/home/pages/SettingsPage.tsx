import { useState, useEffect } from 'react';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { getSupabaseClient } from '@/lib/supabase/client';
import { PageContainer } from '@/components/layout/PageContainer';

export function SettingsPage() {
  const { data, refetch } = useHomeData();
  const member = data as { couple_id: string; couples: { name: string; dedication: string | null; relationship_start: string | null } } | null;
  const [name, setName] = useState('');
  const [dedication, setDedication] = useState('');
  const [start, setStart] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (member?.couples) {
      setName(member.couples.name ?? '');
      setDedication(member.couples.dedication ?? '');
      setStart(member.couples.relationship_start ?? '');
    }
  }, [member?.couple_id]);

  const handleSave = async () => {
    if (!member?.couple_id) return;
    setSaving(true);
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('couples')
      .update({ name, dedication, relationship_start: start || null })
      .eq('id', member.couple_id);
    if (error) console.error(error);
    await refetch();
    setSaving(false);
  };

  return (
    <PageContainer>
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="font-display text-2xl font-semibold text-text">Configuración</h1>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del álbum" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <textarea value={dedication} onChange={(e) => setDedication(e.target.value)} placeholder="Dedicatoria" className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
        <button onClick={handleSave} disabled={saving} className="w-full rounded-lg bg-secondary text-surface py-2 font-medium disabled:opacity-60">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </PageContainer>
  );
}