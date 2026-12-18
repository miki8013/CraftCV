import React, { useEffect, useRef, useState } from 'react';

interface ScaledSheetFrameProps {
  maxScale: number;
  paperSize?: 'a4' | 'letter';
  maxHeight?: number;
  className?: string;
  children: (effectiveScale: number) => React.ReactNode;
}

export const ScaledSheetFrame: React.FC<ScaledSheetFrameProps> = ({
  maxScale,
  paperSize = 'a4',
  maxHeight,
  className = '',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sheetWidth = paperSize === 'letter' ? 816 : 794;
  const [containerWidth, setContainerWidth] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const effectiveScale =
    containerWidth !== null
      ? Math.max(0.24, Math.min(maxScale, containerWidth / sheetWidth))
      : maxScale;

  return (
    <div
      ref={containerRef}
      className={`flex w-full justify-center overflow-hidden ${className}`}
      style={maxHeight ? { maxHeight } : undefined}
    >
      {children(effectiveScale)}
    </div>
  );
};
