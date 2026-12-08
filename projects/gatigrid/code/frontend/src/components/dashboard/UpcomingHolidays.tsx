import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Gift } from 'lucide-react';
import { format, parseISO, isAfter } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { holidayApi } from '@/lib/api';
import type { Holiday } from '@/types/hrms';

interface UpcomingHolidaysProps {
  className?: string;
}

export function UpcomingHolidays({ className }: UpcomingHolidaysProps) {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHolidays = async () => {
      try {
        const response = await holidayApi.getAll();
        setHolidays(response.data || []);
      } catch (error) {
        console.error('Failed to load holidays:', error);
      } finally {
        setLoading(false);
      }
    };

    loadHolidays();
  }, []);

  const upcomingHolidays = holidays
    .filter((h) => isAfter(parseISO(h.date), new Date()))
    .slice(0, 4);

  if (loading) {
    return (
      <Card className={cn('border border-border/50 shadow-card', className)}>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-secondary" />
            <CardTitle className="text-base font-heading">Upcoming Holidays</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <div className="w-12 h-12 rounded-lg bg-muted animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded animate-pulse" />
                  <div className="h-3 bg-muted rounded w-20 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn('border border-border/50 shadow-card', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Gift className="w-5 h-5 text-secondary" />
          <CardTitle className="text-base font-heading">Upcoming Holidays</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {upcomingHolidays.length === 0 ? (
            <div className="text-center py-4">
              <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No upcoming holidays</p>
            </div>
          ) : (
            upcomingHolidays.map((holiday, index) => (
              <motion.div
                key={holiday.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center justify-center w-12 h-12 rounded-lg bg-secondary/10 text-secondary">
                    <span className="text-xs font-medium">
                      {format(parseISO(holiday.date), 'MMM')}
                    </span>
                    <span className="text-lg font-bold leading-none">
                      {format(parseISO(holiday.date), 'd')}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{holiday.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(parseISO(holiday.date), 'EEEE')}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
