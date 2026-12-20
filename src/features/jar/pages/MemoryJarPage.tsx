import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getHomeData } from '@/features/home/services/home.service';
import { getSupabaseClient } from '@/lib/supabase/client';
import { PageContainer } from '@/components/layout/PageContainer';

type JarMessage = { id: string; message: string; discovered: boolean; created_at: string };

async function getJar(coupleId: string): Promise<JarMessage[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('memory_jar').select('id,message,discovered,created_at').eq('couple_id', coupleId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as JarMessage[];
}

export function MemoryJarPage() {
  const { data: home } = useQuery({ queryKey: ['home-data'], queryFn: getHomeData });
  const coupleId = (home as { couple_id: string } | null)?.couple_id;
  const queryClient = useQueryClient();
  const { data: msgs } = useQuery({ queryKey: ['jar', coupleId], queryFn: () => (coupleId ? getJar(coupleId) : Promise.resolve([])), enabled: !!coupleId });
  const [text, setText] = useState('');
  const [showForm, setShowForm] = useState(false);

  const create = useMutation({
    mutationFn: async () => {
      const supabase = getSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('memory_jar').insert({ couple_id: coupleId, author_id: user?.id, message: text.trim() });
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['jar'] }); setText(''); setShowForm(false); },
  });

  const discover = useMutation({
    mutationFn: async (id: string) => {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('memory_jar').update({ discovered: true, discovered_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jar'] }),
  });

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-text">Frasco de recuerdos</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-lg bg-secondary text-surface px-4 py-2 text-sm font-medium">
          {showForm ? 'Cerrar' : 'Nuevo mensaje'}
        </button>
      </div>
      {showForm && (
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) create.mutate(); }} className="mb-8 space-y-3 max-w-lg rounded-2xl bg-surface border border-primary/50 p-6">
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe un mensaje breve..." required className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          <button type="submit" className="rounded-lg bg-secondary text-surface px-4 py-2 font-medium">Guardar en el frasco</button>
        </form>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {msgs?.map((m) => (
          <div key={m.id} className="rounded-2xl bg-surface border border-primary/50 p-4 space-y-2">
            {m.discovered ? (
              <p className="text-text">{m.message}</p>
            ) : (
              <button onClick={() => discover.mutate(m.id)} className="text-secondary hover:underline">Abrir mensaje</button>
            )}
            <p className="text-xs text-muted">{new Date(m.created_at).toLocaleDateString()}</p>
          </div>
        ))}
      </div>
      {(!msgs || msgs.length === 0) && <p className="text-muted text-center mt-8">El frasco está vacío.</p>}
    </PageContainer>
  );
}