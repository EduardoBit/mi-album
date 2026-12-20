import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { PageContainer } from '@/components/layout/PageContainer';

type Capsule = { id: string; title: string; content: string; available_at: string; created_at: string };

async function getCapsules(coupleId: string): Promise<Capsule[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('time_capsules').select('*').eq('couple_id', coupleId).order('available_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Capsule[];
}

export function TimeCapsulesPage() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const { data: capsules } = useQuery({ queryKey: ['capsules', coupleId], queryFn: () => (coupleId ? getCapsules(coupleId) : Promise.resolve([])), enabled: !!coupleId });
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [availableAt, setAvailableAt] = useState('');
  const [showForm, setShowForm] = useState(false);

  const create = useMutation({
    mutationFn: async () => {
      const supabase = getSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('time_capsules').insert({ couple_id: coupleId, author_id: user?.id, title: title.trim(), content: content.trim(), available_at: availableAt });
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['capsules'] }); setTitle(''); setContent(''); setAvailableAt(''); setShowForm(false); },
  });

  const now = new Date();
  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Cápsulas del tiempo</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nueva cápsula'}
        </button>
      </div>
      {showForm && (
        <form onSubmit={(e) => { e.preventDefault(); if (title.trim() && content.trim() && availableAt) create.mutate(); }} className="mb-8 space-y-3 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Contenido secreto" required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <input type="datetime-local" value={availableAt} onChange={(e) => setAvailableAt(e.target.value)} required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Sellar cápsula</button>
        </form>
      )}
      <div className="space-y-3">
        {capsules?.map((c) => {
          const available = new Date(c.available_at) <= now;
          return (
            <div key={c.id} className="rounded-2xl bg-surface border border-primary/50 p-5 space-y-2">
              <h2 className="font-display text-lg font-semibold text-text">{c.title}</h2>
              <p className="text-xs text-muted">Se abre: {new Date(c.available_at).toLocaleString()}</p>
              {available ? (
                <p className="text-sm text-secondary">{c.content}</p>
              ) : (
                <p className="text-sm text-muted italic">🔒 Cápsula sellada hasta la fecha indicada.</p>
              )}
            </div>
          );
        })}
      </div>
      {(!capsules || capsules.length === 0) && <p className="text-muted text-center mt-8">No hay cápsulas.</p>}
    </PageContainer>
  );
}