/** A picture of the site, made small for a wall. Kept apart from the buildings, so that the page doesn't load them at once. */
export const small = (src: string, wide = 384) => (src.startsWith('/') && !src.startsWith('/api') ? `/_next/image?url=${encodeURIComponent(src)}&w=${wide}&q=75` : src);
