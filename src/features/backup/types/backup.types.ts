export type BackupManifest = {
  version: string;
  created_at: string;
  couple_id: string;
};

export async function buildBackupManifest(coupleId: string): Promise<BackupManifest> {
  return { version: '1.0', created_at: new Date().toISOString(), couple_id: coupleId };
}