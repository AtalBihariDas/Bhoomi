'use client';

import Link from 'next/link';
import { Button, Card } from '@/components/ui/primitives';

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <div className="page-shell py-10">
      <Card className="mx-auto max-w-xl space-y-4 p-6 sm:p-8">
        <h1 className="section-title">Bhoomi couldn’t load this page</h1>
        <p role="alert" className="text-sm">
          Try again or return to Explore to continue browsing.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={reset}>Try again</Button>
          <Link className="ui-button ui-button-secondary" href="/properties">Explore properties</Link>
        </div>
      </Card>
    </div>
  );
}
