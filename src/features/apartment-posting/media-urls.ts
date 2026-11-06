/** Kept existing gallery URLs first, then newly uploaded ones. */
export function mergeImageUrls(kept: string[], uploaded: string[]): string[] {
  return [...kept, ...uploaded]
}
