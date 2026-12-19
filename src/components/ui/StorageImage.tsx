'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { refreshSignedUrl } from '@/lib/data/supabaseService';

type StorageBucket = 'avatars' | 'drawings' | 'journal';

interface StorageImageProps {
  src?: string | null;
  alt: string;
  bucket: StorageBucket;
  storagePath?: string | null;
  className?: string;
  fallback?: React.ReactNode;
}

/**
 * Renders a private Supabase Storage image with automatic one-shot signed-URL
 * refresh if the cached URL expires while the PWA is suspended or backgrounded.
 */
export function StorageImage({
  src,
  alt,
  bucket,
  storagePath,
  className = '',
  fallback,
}: StorageImageProps) {
  const [currentSrc, setCurrentSrc] = useState<string | null>(src ?? null);
  const [failed, setFailed] = useState(false);
  const retriedRef = useRef(false);

  useEffect(() => {
    setCurrentSrc(src ?? null);
    setFailed(false);
    retriedRef.current = false;
  }, [src, storagePath]);

  async function handleError() {
    if (
      !retriedRef.current &&
      storagePath &&
      !storagePath.startsWith('demo') &&
      !storagePath.startsWith('data:')
    ) {
      retriedRef.current = true;
      try {
        const refreshed = await refreshSignedUrl(bucket, storagePath);
        if (refreshed && refreshed !== currentSrc) {
          setCurrentSrc(refreshed);
          return;
        }
      } catch {
        // Fall through to broken-image fallback
      }
    }
    setFailed(true);
  }

  if (!currentSrc || failed) {
    if (fallback !== undefined) {
      return <>{fallback}</>;
    }
    return (
      <div
        className={`flex h-full w-full items-center justify-center ${className}`}
        style={{
          backgroundColor: 'var(--bg-surface-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <ImageOff className="h-6 w-6 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      onError={() => void handleError()}
      className={className}
    />
  );
}
