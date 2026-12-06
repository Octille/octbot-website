import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Credits',
  description: 'The item art and text-to-speech voices OctBot uses, and their authors and licences.',
};

export default function Credits() {
  return <LegalPage file="credits.md" />;
}
