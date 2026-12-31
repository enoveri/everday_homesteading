import Image from "next/image";

type Spot = React.CSSProperties;

const LAYOUTS: Record<"wide" | "tile" | "badge", Spot[]> = {
  // Scattered over the right-hand side of a banner, text sits left.
  wide: [
    { right: "22%", top: "10%", height: "88%", rotate: "-6deg", zIndex: 4 },
    { right: "-4%", top: "36%", height: "78%", rotate: "8deg", zIndex: 3 },
    { right: "-2%", top: "-12%", height: "68%", rotate: "10deg", zIndex: 1 },
    { right: "50%", top: "-14%", height: "66%", rotate: "-14deg", zIndex: 2 },
    { right: "46%", top: "48%", height: "62%", rotate: "4deg", zIndex: 5 },
  ],
  // Lead product centred with two tucked behind it.
  tile: [
    { left: "50%", top: "4%", height: "94%", translate: "-50% 0", rotate: "-4deg", zIndex: 3 },
    { right: "-3%", top: "-8%", height: "56%", rotate: "14deg", zIndex: 1 },
    { left: "-3%", top: "-6%", height: "56%", rotate: "-14deg", zIndex: 1 },
  ],
  badge: [{ inset: "8%", height: "84%" }],
};

/** Decorative group of product cut-outs. The parent sets size and colour. */
export function Cutouts({
  images,
  layout,
  eager = false,
}: {
  images: string[];
  layout: keyof typeof LAYOUTS;
  eager?: boolean;
}) {
  const badge = layout === "badge";
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 isolate overflow-hidden">
      {LAYOUTS[layout].slice(0, images.length).map((spot, i) => (
        <span key={images[i]} className="absolute aspect-square" style={spot}>
          <Image
            src={images[i]}
            alt=""
            fill
            loading={eager ? "eager" : "lazy"}
            sizes={badge ? "48px" : layout === "wide" ? "420px" : "300px"}
            className={`object-contain ${badge ? "" : "drop-shadow-[0_14px_14px_rgb(0_0_0/0.28)]"}`}
          />
        </span>
      ))}
    </span>
  );
}