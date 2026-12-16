'use client';

import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef, useEffect } from 'react';

interface VirtualListProps<T> {
  items: T[];
  estimateSize?: number;
  overscan?: number;
  children: (virtualItem: {
    index: number;
    start: number;
    end: number;
    item: T;
  }) => React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function VirtualList<T>({
  items,
  estimateSize = 80,
  overscan = 5,
  children,
  className,
  style,
}: VirtualListProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize,
    overscan,
    paddingStart: 0,
    paddingEnd: 0,
  });

  return (
    <div
      ref={parentRef}
      className={className}
      style={{ height: '100%', overflow: 'auto', ...style }}
    >
      <div style={{ height: virtualizer.getTotalSize(), width: '100%', position: 'relative' }}>
        {virtualizer.getVirtualItems().map(virtualRow => (
          <div
            key={virtualRow.key}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: virtualRow.size,
              transform: `translateY(${virtualRow.start}px)`,
            }}
          >
            {children({
              index: virtualRow.index,
              start: virtualRow.start,
              end: virtualRow.end,
              item: items[virtualRow.index],
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
