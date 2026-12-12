import Link from 'next/link';
import { EmptyState } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <main className="page-shell py-10">
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        title="Page not found"
        description="Check the address or browse currently published properties."
        action={<Link href="/properties" className="ui-button ui-button-primary">Explore properties</Link>}
      />
    </main>
  );
}
