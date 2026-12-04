import { useParams, Link } from 'react-router';
import { useChapters } from '@/features/chapters/hooks/useChapters';
import { PageContainer } from '@/components/layout/PageContainer';

export function ChapterDetailPage() {
  const { id } = useParams();
  const { data: chapters } = useChapters();
  const chapter = chapters?.find((c) => c.id === id);

  if (!chapter) {
    return (
      <PageContainer>
        <p className="text-muted">Capítulo no encontrado.</p>
        <Link to="/app/story" className="text-secondary underline">Volver</Link>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <Link to="/app/story" className="text-sm text-secondary hover:underline mb-4 inline-block">← Volver a capítulos</Link>
      <h1 className="font-display text-3xl font-semibold text-text mb-2">{chapter.title}</h1>
      {chapter.description && <p className="text-secondary mb-4">{chapter.description}</p>}
      <p className="text-sm text-muted">Los recuerdos de este capítulo aparecerán aquí.</p>
    </PageContainer>
  );
}