export function withBaseUrl(path: string): string {
  if (!path || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path)) return path;
  const base = import.meta.env.BASE_URL;
  return path.startsWith(base) ? path : base + path.replace(/^\/+/, '');
}
