// Use the square JPEG for search results, organization metadata and link previews.
export const METADATA_LOGO_FILE = "logosrijan1.jpeg";
export const METADATA_LOGO_URL = `/${METADATA_LOGO_FILE}`;

export const LOGOS = {
  light: { src: "/logosrijan.png", size: 1080 },
  dark: { src: METADATA_LOGO_URL, size: 1600 },
};

// Frame the central wordmark in the square image without stretching it.
export const LOGO_RATIO = 2.8;
