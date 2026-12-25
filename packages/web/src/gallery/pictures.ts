/** A generated picture, so that the gallery loads nothing from other sites. */
export const portrait = (text: string, hue: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.8 0.09 ${hue})"/><stop offset="1" stop-color="oklch(0.45 0.13 ${hue + 60})"/></linearGradient></defs><rect width="160" height="160" fill="url(#g)"/><circle cx="118" cy="44" r="22" fill="oklch(0.95 0.05 ${hue})" opacity=".7"/><path d="M0 130 50 80 90 118 120 92 160 128V160H0Z" fill="oklch(0.3 0.08 ${hue + 40})" opacity=".55"/>${text === "" || text === "photo" ? "" : `<text x="80" y="96" text-anchor="middle" font-family="sans-serif" font-size="48" font-weight="600" fill="white">${text}</text>`}</svg>`,
  )}`;
