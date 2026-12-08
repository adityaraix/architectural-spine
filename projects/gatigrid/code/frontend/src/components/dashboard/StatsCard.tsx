import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning';
  className?: string;
}

const variantStyles = {
  default: {
    icon: 'bg-muted text-muted-foreground',
    accent: 'text-foreground',
  },
  primary: {
    icon: 'bg-primary/10 text-primary',
    accent: 'text-primary',
  },
  secondary: {
    icon: 'bg-secondary/10 text-secondary',
    accent: 'text-secondary',
  },
  success: {
    icon: 'bg-success/10 text-success',
    accent: 'text-success',
  },
  warning: {
    icon: 'bg-warning/10 text-warning',
    accent: 'text-warning',
  },
};

export function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
  className,
}: StatsCardProps) {
  const styles = variantStyles[variant];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <Card className={cn('border border-border/50 shadow-card hover:shadow-elevated transition-shadow', className)}>
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
              <div className="flex items-baseline gap-2">
                <span className={cn('text-3xl font-heading font-bold', styles.accent)}>
                  {value}
                </span>
                {trend && (
                  <span
                    className={cn(
                      'text-xs font-medium px-1.5 py-0.5 rounded',
                      trend.isPositive
                        ? 'bg-success/10 text-success'
                        : 'bg-destructive/10 text-destructive'
                    )}
                  >
                    {trend.isPositive ? '+' : ''}{trend.value}%
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
              )}
            </div>
            <div className={cn('p-3 rounded-xl', styles.icon)}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
