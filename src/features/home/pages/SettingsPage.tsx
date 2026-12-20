import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { ImagePlus } from 'lucide-react';
import { useHomeData } from '@/features/home/hooks/useHomeData';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { getSupabaseClient } from '@/lib/supabase/client';
import { getSignedUrl, uploadMedia, replaceMediaReference, deleteMediaAssetSafely } from '@/features/memories/services/media.service';
import { PageContainer } from '@/components/layout/PageContainer';

const COVER_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_COVER_SIZE = 15 * 1024 * 1024;

function Label({ k }: { k: string }) {
  return (
    <p className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8C7B65] mb-1">
      {k}
    </p>
  );
}

type CoupleData = {
  couple_id: string;
  couples: {
    name: string;
    dedication: string | null;
    relationship_start: string | null;
    cover_media_id: string | null;
  };
};

export function SettingsPage() {
  const { data, refetch } = useHomeData();
  const { user } = useAuth();
  const member = data as CoupleData | null;

  const [name, setName] = useState('');
  const [dedication, setDedication] = useState('');
  const [start, setStart] = useState('');
  const [saving, setSaving] = useState(false);

  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (member?.couples) {
      setName(member.couples.name ?? '');
      setDedication(member.couples.dedication ?? '');
      setStart(member.couples.relationship_start ?? '');
    }
  }, [member?.couple_id]);

  const coverMediaId = member?.couples.cover_media_id ?? null;
  useEffect(() => {
    let cancelled = false;
    setCoverUrl(null);
    if (!coverMediaId) return;
    (async () => {
      const supabase = getSupabaseClient();
      const { data: media } = await supabase.from('media_assets').select('storage_path').eq('id', coverMediaId).maybeSingle();
      if (!media?.storage_path) return;
      const url = await getSignedUrl(media.storage_path);
      if (!cancelled) setCoverUrl(url);
    })();
    return () => { cancelled = true; };
  }, [coverMediaId]);

  useEffect(() => {
    if (!selectedFile) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleSave = async () => {
    if (!member?.couple_id) return;
    setSaving(true);
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('couples')
      .update({ name, dedication, relationship_start: start || null })
      .eq('id', member.couple_id);
    if (error) toast.error(error.message);
    else toast.success('Configuración guardada');
    await refetch();
    setSaving(false);
  };

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (!COVER_MIME.includes(file.type)) { toast.error('Formato no permitido. Usa JPG, PNG o WebP.'); return; }
    if (file.size > MAX_COVER_SIZE) { toast.error('La imagen supera los 15 MB.'); return; }
    setSelectedFile(file);
  };

  const handleCancelSelection = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSaveCover = async () => {
    if (!selectedFile || !member?.couple_id || !user || uploading) return;
    setUploading(true);
    try {
      const asset = await uploadMedia({ coupleId: member.couple_id, memoryId: null, file: selectedFile, userId: user.id });
      await replaceMediaReference({
        table: 'couples',
        id: member.couple_id,
        column: 'cover_media_id',
        newMediaId: asset.id,
        previousMediaId: coverMediaId,
      });
      await refetch();
      handleCancelSelection();
      toast.success('Fotografía de portada actualizada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la portada');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveCover = async () => {
    if (!member?.couple_id || uploading) return;
    setUploading(true);
    try {
      const previous = coverMediaId;
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('couples')
        .update({ cover_media_id: null })
        .eq('id', member.couple_id);
      if (error) throw error;
      await refetch();
      if (previous) {
        try {
          await deleteMediaAssetSafely(previous);
        } catch (err) {
          if (!(err instanceof Error && err.message.includes('todavía está en uso'))) {
            console.warn('No se pudo limpiar la portada anterior:', err);
          }
        }
      }
      toast.success('Fotografía de portada eliminada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo quitar la portada');
    } finally {
      setUploading(false);
    }
  };

  const busy = saving || uploading;

  return (
    <PageContainer>
      <div className="max-w-xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-semibold text-text">Configuración</h1>
            <p className="text-sm italic text-muted">Personaliza los detalles y la portada de nuestro libro</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/80 border border-[#E8E0D5] p-6 sm:p-8 space-y-6">
          {/* Datos generales */}
          <div className="space-y-3">
            <Label k="TÍTULO DEL ÁLBUM" />
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label k="INTRODUCCIÓN / DEDICATORIA" />
                <textarea
                  value={dedication}
                  onChange={(e) => setDedication(e.target.value)}
                  maxLength={1500}
                  rows={6}
                  className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background [scrollbar-width:thin] [scrollbar-color:#B08D57_transparent]"
                />
              </div>
              <p className="text-xs text-[#A6895D]">{dedication.length} / 1500</p>
            </div>

            <Label k="FECHA DE INICIO" />
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full rounded-lg border border-primary/60 px-3 py-2 bg-background" />
          </div>

          <button onClick={handleSave} disabled={busy} className="w-full rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2 font-medium shadow-md hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors">
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>

          {/* Fotografía de portada */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-text">Fotografía de portada</h2>

            <div className="flex flex-col sm:flex-row gap-3 items-start">
              <div className="flex justify-center">
                {previewUrl ? (
                  <img src={previewUrl} alt="Vista previa de la portada" className="w-40 aspect-[3/4] object-cover rounded-r-[12px] rounded-l-[2px] border border-primary/60" />
                ) : coverUrl ? (
                  <img src={coverUrl} alt="Portada actual" className="w-40 aspect-[3/4] object-cover rounded-r-[12px] rounded-l-[2px] border border-primary/60" />
                ) : (
                  <div className="w-40 aspect-[3/4] flex items-center justify-center rounded-r-[12px] rounded-l-[2px] border border-dashed border-primary/60 text-xs text-muted">
                    Sin portada
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 w-full sm:w-auto sm:ml-4">
                <input
                  ref={fileInputRef}
                  id="cover-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleSelectFile}
                  disabled={uploading}
                  className="hidden"
                />
                <label
                  htmlFor="cover-file"
                  className={`flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#B08D57] bg-[#FAF9F6] px-4 py-3 text-sm font-medium text-[#A6895D] cursor-pointer transition-colors hover:bg-[#EFE9DF] hover:text-[#B08D57] ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  {selectedFile ? 'Cambiar imagen seleccionada' : 'Seleccionar fotografía'}
                </label>

                {selectedFile && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted truncate">{selectedFile.name}</p>
                    <div className="flex gap-2">
                      <button onClick={handleSaveCover} disabled={busy} className="flex-1 rounded-lg bg-[#B08D57] text-[#FAF8F5] py-2 text-sm font-medium shadow-sm hover:bg-[#9A7A4E] disabled:opacity-60 transition-colors">
                        {uploading ? 'Subiendo…' : 'Guardar portada'}
                      </button>
                      <button onClick={handleCancelSelection} disabled={uploading} className="flex-1 rounded-lg border border-[#FBE9E7] py-2 text-sm font-medium text-[#D8433B] hover:bg-[#FDECEC] disabled:opacity-60 transition-colors">
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {!selectedFile && coverUrl && (
                  <button onClick={handleRemoveCover} disabled={busy} className="w-full rounded-lg border border-[#FBE9E7] py-2 text-sm font-medium text-[#D8433B] hover:bg-[#FDECEC] disabled:opacity-60 transition-colors">
                    Quitar fotografía
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}