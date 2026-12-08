import { Icon } from '@/components/ui/icon';
import type { NavIcon } from './nav-items';

export function NavGlyph({ name, className = 'h-[18px] w-[18px]' }: { name: NavIcon; className?: string }) {
  return <Icon name={name} className={className} />;
}
