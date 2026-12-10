import type { ReactNode } from 'react';
import { vazirmatn } from '@/fonts/vazirmatn';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <div className={vazirmatn.className}>{children}</div>;
}
