import { useState, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { holidayApi } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface Holiday {
  id: string;
  name: string;
  date: string;
}

interface HolidayCalendarProps {
  className?: string;
  onDateSelect?: (date: Date) => void;
  selectedDate?: Date;
  showHolidaysOnly?: boolean;
}

export default function HolidayCalendar({ 
  className, 
  onDateSelect, 
  selectedDate,
  showHolidaysOnly = false 
}: HolidayCalendarProps) {
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(false);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Load holidays for current month
  useEffect(() => {
    loadHolidays();
  }, [currentDate]);

  const loadHolidays = async () => {
    try {
      setLoading(true);
      const response = await holidayApi.getAll();
      
      // Filter holidays for current month
      const monthHolidays = (response.data || []).filter((holiday: Holiday) => {
        const holidayDate = new Date(holiday.date);
        return isSameMonth(holidayDate, currentDate);
      });
      
      setHolidays(monthHolidays);
    } catch (error) {
      console.error('Failed to load holidays:', error);
      toast({
        title: 'Error',
        description: 'Failed to load holidays for calendar.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getHolidayForDate = (date: Date) => {
    return holidays.find(holiday => 
      isSameDay(new Date(holiday.date), date)
    );
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => 
      direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };

  const handleDateClick = (date: Date) => {
    if (onDateSelect) {
      onDateSelect(date);
    }
  };

  const isToday = (date: Date) => isSameDay(date, new Date());
  const isSelected = (date: Date) => selectedDate && isSameDay(date, selectedDate);

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-primary" />
            Holiday Calendar
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth('prev')}
              disabled={loading}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium min-w-[120px] text-center">
              {format(currentDate, 'MMMM yyyy')}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateMonth('next')}
              disabled={loading}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Calendar Grid */}
        <div className="space-y-4">
          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-sm font-medium text-muted-foreground">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((date) => {
              const holiday = getHolidayForDate(date);
              const hasHoliday = !!holiday;
              const dayIsToday = isToday(date);
              const dayIsSelected = isSelected(date);

              if (showHolidaysOnly && !hasHoliday) {
                return <div key={date.toISOString()} className="h-10" />;
              }

              return (
                <button
                  key={date.toISOString()}
                  onClick={() => handleDateClick(date)}
                  className={cn(
                    "h-10 w-full text-sm rounded-md transition-colors relative",
                    "hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary",
                    {
                      "bg-primary text-primary-foreground": dayIsSelected,
                      "bg-muted": dayIsToday && !dayIsSelected,
                      "text-muted-foreground": !isSameMonth(date, currentDate),
                      "bg-green-100 text-green-800 hover:bg-green-200": hasHoliday && !dayIsSelected,
                    }
                  )}
                  title={holiday ? holiday.name : undefined}
                >
                  <span className="relative z-10">
                    {format(date, 'd')}
                  </span>
                  
                  {/* Holiday indicator */}
                  {hasHoliday && (
                    <div className="absolute bottom-0.5 left-1/2 transform -translate-x-1/2">
                      <div className="w-1.5 h-1.5 bg-green-600 rounded-full" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Holiday List for Current Month */}
        {holidays.length > 0 && (
          <div className="mt-6 space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">
              Holidays in {format(currentDate, 'MMMM yyyy')}
            </h4>
            <div className="space-y-2">
              {holidays.map((holiday) => (
                <div
                  key={holiday.id}
                  className="flex items-center justify-between p-2 bg-green-50 rounded-lg border border-green-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-green-600 rounded-full" />
                    <span className="text-sm font-medium">{holiday.name}</span>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {format(new Date(holiday.date), 'MMM d')}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No holidays message */}
        {holidays.length === 0 && !loading && (
          <div className="mt-6 text-center py-4">
            <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No holidays in {format(currentDate, 'MMMM yyyy')}
            </p>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="mt-6 text-center py-4">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto" />
            <p className="text-sm text-muted-foreground mt-2">Loading holidays...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}