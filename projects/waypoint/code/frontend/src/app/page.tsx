import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LandingPage } from '@/components/marketing/landing-page';
import { landingDestination, sessionCookieName, SITE_DESCRIPTION } from '@/components/marketing/landing-logic';

const TITLE = 'Waypoint: your personal learning and creation system';

export const metadata: Metadata = {
  title: TITLE,
  description: SITE_DESCRIPTION,
  openGraph: { title: TITLE, description: SITE_DESCRIPTION, type: 'website', siteName: 'Waypoint' },
  twitter: { card: 'summary', title: TITLE, description: SITE_DESCRIPTION },
};

export default async function RootPage() {
  const jar = await cookies();
  if (landingDestination(jar.get(sessionCookieName())?.value) === 'app') redirect('/today');
  return <LandingPage />;
}
