/**
 * Resolves root-relative public asset paths (`/models/...`, `/graphics/...`, `/sounds/...`)
 * against Vite's configured `BASE_URL` so builds work identically at `/` and subpaths
 * such as GitHub Pages (`/backrooms/`).
 */
export function resolveAssetUrl(url) {
    if (!url || !url.startsWith('/')) return url;
    const base = import.meta.env?.BASE_URL || '/';
    return `${base}${url.slice(1)}`;
}
