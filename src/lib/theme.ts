export const THEME_KEY = "srijan-theme";

// The server ships light. Restore a saved dark preference before first paint.
export const THEME_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(THEME_KEY)})==="dark")document.documentElement.dataset.theme="dark"}catch{}`;
