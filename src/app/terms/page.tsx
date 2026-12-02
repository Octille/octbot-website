import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms for using OctBot.',
};

export default function Terms() {
  return <LegalPage file="terms.md" />;
}
