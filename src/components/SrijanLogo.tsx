import Image from "next/image";
import { LOGO_RATIO, LOGO_URL } from "@/lib/logo";

export function SrijanLogo({ onLoad }: { onLoad?: (image: HTMLImageElement) => void }) {
  return (
    <Image
      src={LOGO_URL}
      alt="Srijan Club"
      width={1600}
      height={1600}
      className="srijan-logo"
      style={{ aspectRatio: LOGO_RATIO }}
      loading="eager"
      unoptimized
      onLoad={onLoad && ((event) => onLoad(event.currentTarget))}
    />
  );
}
