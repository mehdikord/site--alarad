import { log } from './client';
import { MEDIA_FOLDERS, ensureFolder } from './media';

/** MediaFolderSeeder — the media library's standard folder tree */
export async function mediaFolderSeeder() {
  for (const [p, name] of MEDIA_FOLDERS) await ensureFolder(p, name);
  log('MediaFolderSeeder', `${MEDIA_FOLDERS.length} folders ready`);
}
