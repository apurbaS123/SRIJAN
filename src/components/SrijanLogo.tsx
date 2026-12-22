import Image from "next/image";
import { LOGO_RATIO, LOGOS } from "@/lib/logo";
import type { Theme } from "./ThemeToggle";

export function SrijanLogo({ onLoad }: { onLoad?: (theme: Theme, image: HTMLImageElement) => void }) {
  return (["light", "dark"] as const).map((theme) => {
    const { src, size } = LOGOS[theme];
    return (
      <Image
        key={theme}
        src={src}
        alt="Srijan Club"
        width={size}
        height={size}
        className={`srijan-logo srijan-logo-${theme}`}
        style={{ aspectRatio: LOGO_RATIO }}
        unoptimized
        onLoad={onLoad && ((event) => onLoad(theme, event.currentTarget))}
      />
    );
  });
}
