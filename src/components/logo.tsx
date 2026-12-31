import Image from "next/image";
import badge from "../../public/logo-badge.png";

/** The full badge plus a live-text wordmark, as the badge's own lettering is too small to read in a header. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Image src={badge} alt="" sizes="60px" loading="eager" className="size-13 md:size-15" />
      <span className="font-badge uppercase leading-none">
        <span className={`block text-sm font-extrabold tracking-[0.02em] ${light ? "text-sun" : "text-olive"}`}>Everyday</span>
        <span className={`block text-[21px] font-extrabold leading-[0.95] ${light ? "text-white" : "text-brand"}`}>Homesteading</span>
      </span>
    </span>
  );
}