import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Voices and credits',
  description: 'The text-to-speech voices OctBot uses, and their authors and licences.',
};

export default function Credits() {
  return <LegalPage file="credits.md" />;
}
