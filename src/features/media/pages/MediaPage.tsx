import { MediaGallery } from '@/features/media/components/MediaGallery';
import { PageContainer } from '@/components/layout/PageContainer';

export function MediaPage() {
  return (
    <PageContainer>
      <h1 className="font-display text-2xl font-semibold text-text mb-6">Multimedia</h1>
      <MediaGallery />
    </PageContainer>
  );
}