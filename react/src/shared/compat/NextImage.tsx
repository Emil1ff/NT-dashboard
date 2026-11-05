import { forwardRef, type ImgHTMLAttributes } from 'react';

export interface NextImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  fill?: boolean;
  preload?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
}

const NextImage = forwardRef<HTMLImageElement, NextImageProps>(function NextImage(
  {
    src,
    alt,
    fill,
    preload,
    priority,
    unoptimized: _unoptimized,
    style,
    loading,
    fetchPriority,
    ...props
  },
  ref
) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Vite serves bundled images without Next's image optimizer.
    <img
      ref={ref}
      src={src}
      alt={alt}
      style={
        fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style
      }
      loading={loading ?? (preload || priority ? 'eager' : undefined)}
      fetchPriority={preload || priority ? 'high' : fetchPriority}
      {...props}
    />
  );
});

export default NextImage;
