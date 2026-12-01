'use client';

import Link from 'next/link';
import { ErrorState } from '@/components/ui/error-state';
import { Button } from '@/components/ui/button';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <ErrorState
        description="An unexpected error occurred. Please try again."
        onRetry={reset}
        action={
          <Link href="/">
            <Button variant="outline">Go Home</Button>
          </Link>
        }
      />
    </div>
  );
}
