import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AttendanceDay {
  date: string;
  day: string;
  status: 'present' | 'absent' | 'late' | 'leave' | 'weekend' | 'holiday';
}

interface AttendanceChartProps {
  data?: AttendanceDay[];
  className?: string;
}

const statusColors = {
  present: 'bg-success',
  absent: 'bg-destructive',
  late: 'bg-warning',
  leave: 'bg-info',
  weekend: 'bg-muted',
  holiday: 'bg-secondary',
};

const statusLabels = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  leave: 'On Leave',
  weekend: 'Weekend',
  holiday: 'Holiday',
};

// Generate mock data for the last 30 days
const generateMockData = (): AttendanceDay[] => {
  const data: AttendanceDay[] = [];
  const today = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    const dayOfWeek = date.getDay();
    const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    
    let status: AttendanceDay['status'];
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      status = 'weekend';
    } else {
      const rand = Math.random();
      if (rand > 0.9) status = 'late';
      else if (rand > 0.85) status = 'leave';
      else if (rand > 0.8) status = 'absent';
      else status = 'present';
    }
    
    data.push({
      date: date.toISOString().split('T')[0],
      day: dayNames[dayOfWeek],
      status,
    });
  }
  
  return data;
};

export function AttendanceChart({ data = generateMockData(), className }: AttendanceChartProps) {
  const presentDays = data.filter((d) => d.status === 'present' || d.status === 'late').length;
  const workDays = data.filter((d) => d.status !== 'weekend' && d.status !== 'holiday').length;
  const attendanceRate = workDays > 0 ? Math.round((presentDays / workDays) * 100) : 0;

  return (
    <Card className={cn('border border-border/50 shadow-card', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-heading">30-Day Attendance</CardTitle>
          <span className="text-sm font-medium text-primary">{attendanceRate}% Rate</span>
        </div>
      </CardHeader>
      <CardContent>
        {/* Attendance Grid */}
        <div className="grid grid-cols-10 gap-1.5 mb-4">
          {data.map((day, index) => (
            <motion.div
              key={day.date}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: index * 0.02, duration: 0.2 }}
              className="group relative"
            >
              <div
                className={cn(
                  'w-full aspect-square rounded-sm transition-transform hover:scale-110',
                  statusColors[day.status]
                )}
              />
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-popover border border-border rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 shadow-elevated">
                <p className="font-medium">{day.date}</p>
                <p className="text-muted-foreground">{statusLabels[day.status]}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 text-xs">
          {Object.entries(statusLabels).map(([key, label]) => (
            <div key={key} className="flex items-center gap-1.5">
              <div className={cn('w-3 h-3 rounded-sm', statusColors[key as keyof typeof statusColors])} />
              <span className="text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
