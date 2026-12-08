import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface LeaveOnDate {
  id: string;
  employeeName: string;
  leaveType: string;
  leaveTypeCode: string;
  colorCode?: string;
  halfDayType: 'NONE' | 'FIRST_HALF' | 'SECOND_HALF';
}

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  leaves: LeaveOnDate[];
}

interface TeamLeaveCalendarProps {
  onDateClick?: (date: Date, leaves: LeaveOnDate[]) => void;
}

export function TeamLeaveCalendar({ onDateClick }: TeamLeaveCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<CalendarDay[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCalendarData();
  }, [currentDate]);

  const loadCalendarData = async () => {
    try {
      setLoading(true);
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();
      
      const response = await leaveApi.getTeamLeaveCalendar(month, year);
      const leavesData = response.data;

      // Build calendar grid
      const firstDay = new Date(year, month - 1, 1);
      const lastDay = new Date(year, month, 0);
      const startDate = new Date(firstDay);
      startDate.setDate(startDate.getDate() - startDate.getDay()); // Start from Sunday

      const days: CalendarDay[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (let i = 0; i < 42; i++) { // 6 weeks
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);
        
        const dateStr = date.toISOString().split('T')[0];
        const leavesOnDate = leavesData.filter((l: any) => {
          const leaveFrom = new Date(l.fromDate);
          const leaveTo = new Date(l.toDate);
          return date >= leaveFrom && date <= leaveTo;
        }).map((l: any) => ({
          id: l.id,
          employeeName: l.employeeName,
          leaveType: l.leaveType,
          leaveTypeCode: l.leaveTypeCode,
          colorCode: l.colorCode,
          halfDayType: l.halfDayType
        }));

        days.push({
          date,
          isCurrentMonth: date.getMonth() === month - 1,
          isToday: date.toDateString() === today.toDateString(),
          isWeekend: date.getDay() === 0 || date.getDay() === 6,
          leaves: leavesOnDate
        });
      }

      setCalendarData(days);
    } catch (error) {
      console.error('Failed to load calendar:', error);
      toast.error('Failed to load team calendar');
    } finally {
      setLoading(false);
    }
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-lg p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 42 }).map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-lg">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <Users className="h-5 w-5 text-teal-600" />
            Team Leave Calendar
          </h2>
          <div className="flex items-center gap-4">
            <button
              onClick={previousMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="h-5 w-5 text-gray-600" />
            </button>
            <span className="text-lg font-medium text-gray-900 min-w-[180px] text-center">
              {monthName}
            </span>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-6">
        {/* Week Days Header */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {weekDays.map(day => (
            <div key={day} className="text-center text-sm font-medium text-gray-600 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-2">
          {calendarData.map((day, index) => (
            <div
              key={index}
              onClick={() => day.leaves.length > 0 && onDateClick?.(day.date, day.leaves)}
              className={`
                min-h-[80px] p-2 rounded-lg border transition-all
                ${day.isCurrentMonth ? 'bg-white' : 'bg-gray-50'}
                ${day.isToday ? 'border-teal-500 border-2' : 'border-gray-200'}
                ${day.isWeekend ? 'bg-gray-100' : ''}
                ${day.leaves.length > 0 ? 'cursor-pointer hover:shadow-md' : ''}
              `}
            >
              <div className={`text-sm font-medium mb-1 ${
                day.isToday ? 'text-teal-600' : 
                day.isCurrentMonth ? 'text-gray-900' : 'text-gray-400'
              }`}>
                {day.date.getDate()}
              </div>
              
              {day.leaves.length > 0 && (
                <div className="space-y-1">
                  {day.leaves.slice(0, 2).map((leave, idx) => (
                    <div
                      key={idx}
                      className="text-xs px-2 py-1 rounded truncate"
                      style={{
                        backgroundColor: leave.colorCode ? `${leave.colorCode}20` : '#e0f2fe',
                        color: leave.colorCode || '#0369a1'
                      }}
                      title={`${leave.employeeName} - ${leave.leaveType}${leave.halfDayType !== 'NONE' ? ' (Half Day)' : ''}`}
                    >
                      {leave.employeeName.split(' ')[0]}
                      {leave.halfDayType !== 'NONE' && ' (½)'}
                    </div>
                  ))}
                  {day.leaves.length > 2 && (
                    <div className="text-xs text-gray-500 px-2">
                      +{day.leaves.length - 2} more
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="px-6 pb-6 flex items-center gap-4 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-teal-500 rounded"></div>
          <span>Today</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-100 border border-gray-200 rounded"></div>
          <span>Weekend</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs">(½)</span>
          <span>Half Day</span>
        </div>
      </div>
    </div>
  );
}
