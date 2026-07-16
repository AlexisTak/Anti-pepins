import { Metadata } from 'next';
import DocsSdkClient from './DocsSdkClient';

export const metadata: Metadata = {
  title: 'Documentation SDK - Anti-Pépins',
  description: 'Documentation complète du SDK JavaScript Anti-Pépins : installation, API, widget, exemples par framework.',
};

export default function DocsSdkPage() {
  return <DocsSdkClient />;
}
