import { useMemo } from 'react';
import { format, parseISO, startOfWeek, endOfWeek, eachDayOfInterval, subWeeks } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import type { ProjectResponse } from '@/types/hrms';

interface ResponseTrendChartProps {
  responses: ProjectResponse[];
}

export function ResponseTrendChart({ responses }: ResponseTrendChartProps) {
  const chartData = useMemo(() => {
    const now = new Date();
    const fourWeeksAgo = subWeeks(now, 4);
    
    // Get all days in the last 4 weeks
    const days = eachDayOfInterval({
      start: fourWeeksAgo,
      end: now,
    });

    // Count responses per day
    const responseCounts = days.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd');
      const count = responses.filter(r => {
        const responseDay = format(parseISO(r.responseDate), 'yyyy-MM-dd');
        return responseDay === dayStr;
      }).length;

      return {
        date: day,
        count,
        label: format(day, 'MMM d'),
      };
    });

    // Calculate max for scaling
    const maxCount = Math.max(...responseCounts.map(d => d.count), 1);

    return { responseCounts, maxCount };
  }, [responses]);

  const totalResponses = responses.length;
  const avgPerWeek = (totalResponses / 4).toFixed(1);

  return (
    <Card className="border border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Response Trend (Last 4 Weeks)
          </CardTitle>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Avg per week</p>
            <p className="text-sm font-semibold">{avgPerWeek}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {/* Simple bar chart */}
          <div className="flex items-end justify-between gap-1 h-32">
            {chartData.responseCounts.map((data, index) => {
              const height = chartData.maxCount > 0 
                ? (data.count / chartData.maxCount) * 100 
                : 0;
              
              return (
                <div
                  key={index}
                  className="flex-1 flex flex-col items-center gap-1 group"
                >
                  {/* Bar */}
                  <div className="w-full flex flex-col justify-end h-24">
                    <div
                      className="w-full bg-gradient-to-t from-primary to-primary/60 rounded-t transition-all duration-300 group-hover:from-primary/80 group-hover:to-primary/40 relative"
                      style={{ height: `${height}%`, minHeight: data.count > 0 ? '4px' : '0' }}
                    >
                      {/* Tooltip on hover */}
                      {data.count > 0 && (
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground px-2 py-1 rounded text-xs whitespace-nowrap shadow-lg z-10">
                          {data.count} response{data.count !== 1 ? 's' : ''}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Date label (show every 7th day) */}
                  {index % 7 === 0 && (
                    <span className="text-[10px] text-muted-foreground rotate-0">
                      {format(data.date, 'MMM d')}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-4 pt-2 border-t">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-gradient-to-t from-primary to-primary/60" />
              <span className="text-xs text-muted-foreground">Daily Responses</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
