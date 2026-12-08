import type { ReactNode } from 'react';
import { DOWNLOAD_URL, REPO_URL, VERSION } from '@/lib/links';
import { DownloadIcon, GitHubIcon } from './icons';

// A button only renders as an external link when its URL is set. Nothing links nowhere.
function ExternalLink({ url, className, children }: { url: string; className: string; children: ReactNode }) {
  return (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function DownloadButton({ small = false, hideIfMissing = false }: { small?: boolean; hideIfMissing?: boolean }) {
  const className = `btn primary${small ? ' sm' : ''}`;
  if (DOWNLOAD_URL) {
    return (
      <ExternalLink url={DOWNLOAD_URL} className={className}>
        <DownloadIcon />
        Download v{VERSION}
      </ExternalLink>
    );
  }
  // No hosted download yet: point at the working in-page demo instead.
  if (hideIfMissing) return null;
  return (
    <a className={className} href="#demo">
      Try the demo
    </a>
  );
}

export function GitHubButton({ small = false, label = 'View on GitHub' }: { small?: boolean; label?: string }) {
  if (!REPO_URL) return null;
  return (
    <ExternalLink url={REPO_URL} className={`btn${small ? ' sm' : ''}`}>
      <GitHubIcon />
      {label}
    </ExternalLink>
  );
}
