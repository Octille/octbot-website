import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What OctBot stores, why, and how to have it deleted.',
};

export default function Privacy() {
  return <LegalPage file="privacy.md" />;
}
