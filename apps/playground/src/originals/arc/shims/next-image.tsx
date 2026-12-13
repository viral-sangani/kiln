/*
 * Kiln's stand-in for `next/image`, which three Arc blocks import. A plain <img> that understands next/image's
 * `fill`, `priority`, `sizes` and `placeholder` props, so the vendored blocks render unchanged outside Next.js.
 */
import type { CSSProperties, ImgHTMLAttributes } from "react";

export interface StaticImageData {
  src: string;
  width: number;
  height: number;
  blurDataURL?: string;
}

export interface ImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height" | "placeholder"> {
  src: string | StaticImageData;
  alt: string;
  width?: number | `${number}`;
  height?: number | `${number}`;
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  placeholder?: "blur" | "empty" | `data:image/${string}`;
  blurDataURL?: string;
  unoptimized?: boolean;
}

const fillStyle: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

export default function Image({ src, alt, width, height, fill, priority, quality: _quality, placeholder: _placeholder, blurDataURL: _blur, unoptimized: _unoptimized, loading, style, ...props }: ImageProps) {
  const data = typeof src === "string" ? { src, width: undefined, height: undefined } : src;
  return (
    <img
      {...props}
      alt={alt}
      src={data.src}
      width={fill ? undefined : (width ?? data.width)}
      height={fill ? undefined : (height ?? data.height)}
      decoding="async"
      loading={loading ?? (priority ? "eager" : "lazy")}
      style={fill ? { ...fillStyle, ...style } : style}
    />
  );
}
