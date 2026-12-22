export const staticSite = true;

export function imageURL(path) {
  return path.startsWith('/assets/') ? new URL(`.${path}`, import.meta.url).href : path;
}
