import type { ReactNode } from 'react';
import { ListerShell } from '@/components/layout/ListerShell';

export default function ListerLayout({ children }: { children: ReactNode }) {
  return <ListerShell>{children}</ListerShell>;
}
