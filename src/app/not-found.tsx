import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <h1 className="font-serif text-3xl font-bold">העמוד לא נמצא</h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
        נראה שהקישור הזה לא קיים יותר.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-sm font-bold"
        style={{
          backgroundColor: 'var(--accent-primary)',
          color: 'var(--accent-on-primary)',
        }}
      >
        חזרה לדף הבית
      </Link>
    </div>
  );
}
