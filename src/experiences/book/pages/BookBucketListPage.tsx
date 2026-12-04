import { useBucketList } from '@/features/bucket-list/hooks/useBucketList';

export function BookBucketListPage() {
  const { data: items } = useBucketList();
  const pending = items?.filter((i) => !i.completed) ?? [];
  const completed = items?.filter((i) => i.completed) ?? [];
  if (!items || items.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-3">Lo que nos espera</h2>
        <p className="text-[#8A7C70] italic text-sm">Aún no hay metas.</p>
      </div>
    );
  }
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#302A26] mb-4">Lo que nos espera</h2>
      {pending.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium text-[#302A26] mb-2">Pendientes</h3>
          <ul className="space-y-1">
            {pending.map((i) => <li key={i.id} className="text-sm text-[#8A7C70]">○ {i.title}</li>)}
          </ul>
        </div>
      )}
      {completed.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-[#302A26] mb-2">Completadas</h3>
          <ul className="space-y-1">
            {completed.map((i) => <li key={i.id} className="text-sm text-[#8A7C70]">✓ {i.title}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}