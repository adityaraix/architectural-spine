import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  LogIn, 
  LogOut, 
  Users,
  TrendingUp,
  AlertCircle,
  User,
  UserCheck,
  Zap
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, getDay, addMonths, subMonths } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { attendanceApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import TeamAttendanceView from '@/components/attendance/TeamAttendanceView';
import EnhancedAttendance from '@/components/attendance/EnhancedAttendance';

interface AttendanceRecord {
  id: string;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  status: 'PRESENT' | 'ABSENT' | 'HOLIDAY' | 'LEAVE';
  isLate: boolean;
  workingHours?: string;
  holidayName?: string;
}

interface AttendanceSummary {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  holidayDays: number;
  leaveDays: number;
}

interface DayAttendance {
  date: Date;
  record?: AttendanceRecord;
  status: 'PRESENT' | 'ABSENT' | 'HOLIDAY' | 'LEAVE' | 'weekend' | 'future' | 'no-data';
  checkIn?: string;
  checkOut?: string;
  workHours?: string;
  isLate?: boolean;
}

const statusConfig: Record<string, { bg: string; text: string; label: string; color: string }> = {
  PRESENT: { bg: 'bg-green-500', text: 'text-green-600', label: 'Present', color: 'green' },
  ABSENT: { bg: 'bg-red-500', text: 'text-red-600', label: 'Absent', color: 'red' },
  HOLIDAY: { bg: 'bg-blue-500', text: 'text-blue-600', label: 'Holiday', color: 'blue' },
  LEAVE: { bg: 'bg-orange-500', text: 'text-orange-600', label: 'On Leave', color: 'orange' },
  weekend: { bg: 'bg-gray-400', text: 'text-gray-600', label: 'Weekend', color: 'gray' },
  future: { bg: 'bg-gray-200', text: 'text-gray-400', label: 'Future', color: 'gray' },
  'no-data': { bg: 'bg-gray-300', text: 'text-gray-500', label: 'No Data', color: 'gray' },
};

export default function Attendance() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('personal');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<DayAttendance | null>(null);
  const [employeesOnLeave, setEmployeesOnLeave] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [todayStatus, setTodayStatus] = useState<{
    checkedIn: boolean;
    checkInTime?: string;
    canCheckOut: boolean;
  }>({ checkedIn: false, canCheckOut: false });
  
  const [sessionStatus, setSessionStatus] = useState<{
    hasActiveSession: boolean;
    activeSession?: {
      id: string;
      sessionType: 'WORK' | 'BREAK' | 'LUNCH';
      checkInTime: string;
      duration: number;
    };
  }>({ hasActiveSession: false });

  const [todayHoliday, setTodayHoliday] = useState<{
    isHoliday: boolean;
    holidayName?: string;
  }>({ isHoliday: false });

  // Check if user can access team features
  const canAccessTeam = user?.role && ['ADMIN', 'HR', 'MANAGER'].includes(user.role);
  const isHR = user?.role && ['ADMIN', 'HR'].includes(user.role);

  useEffect(() => {
    if (activeTab === 'personal') {
      loadAttendanceData();
      loadSessionStatus(); // Load session status for Classic View
    }
  }, [currentMonth, activeTab]);

  useEffect(() => {
    if (activeTab === 'personal') {
      // Set up real-time updates for session status
      const interval = setInterval(loadSessionStatus, 30000);
      return () => clearInterval(interval);
    }
  }, [activeTab]);

  const loadSessionStatus = async () => {
    try {
      const response = await attendanceApi.getCurrentStatus();
      setSessionStatus({
        hasActiveSession: response.data.hasActiveSession,
        activeSession: response.data.activeSession
      });
      
      // Also update todayStatus for backward compatibility with existing UI
      if (response.data.activeSession) {
        setTodayStatus({
          checkedIn: true,
          checkInTime: response.data.activeSession.checkInTime,
          canCheckOut: true
        });
      } else {
        // Check if user has any sessions today (for display purposes)
        const hasTodaySessions = response.data.todaySessions && response.data.todaySessions.length > 0;
        setTodayStatus({
          checkedIn: hasTodaySessions,
          checkInTime: hasTodaySessions ? response.data.todaySessions[0].checkInTime : undefined,
          canCheckOut: false // No active session means can't check out, but can check in
        });
      }
    } catch (error) {
      console.error('Failed to load session status:', error);
      // Fall back to daily record-based status if session status fails
      checkTodayStatus();
    }
  };

  const loadAttendanceData = async () => {
    try {
      setLoading(true);
      const month = currentMonth.getMonth() + 1;
      const year = currentMonth.getFullYear();
      
      const response = await attendanceApi.getMyAttendance(month, year);
      const attendanceRecords = response.data.attendance;
      setAttendanceData(attendanceRecords);
      setSummary(response.data.summary);
      
      // Update today's status immediately after loading data
      const today = new Date();
      const todayDateStr = today.toISOString().split('T')[0];
      
      const todayRecord = attendanceRecords.find((record: any) => {
        // Convert the record date to local date for comparison
        const recordDate = new Date(record.date);
        const recordDateStr = recordDate.toLocaleDateString('en-CA'); // YYYY-MM-DD format
        return recordDateStr === todayDateStr;
      });

      // Check if today is a holiday
      if (todayRecord && todayRecord.status === 'HOLIDAY') {
        setTodayHoliday({
          isHoliday: true,
          holidayName: todayRecord.holidayName || 'Holiday'
        });
      } else {
        setTodayHoliday({
          isHoliday: false
        });
      }

      if (todayRecord) {
        const newStatus = {
          checkedIn: !!todayRecord.checkInTime,
          checkInTime: todayRecord.checkInTime,
          canCheckOut: !!todayRecord.checkInTime && !todayRecord.checkOutTime
        };
        setTodayStatus(newStatus);
      } else {
        setTodayStatus({
          checkedIn: false,
          canCheckOut: false
        });
      }
    } catch (error) {
      console.error('Failed to load attendance data:', error);
      toast.error('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const checkTodayStatus = () => {
    const today = new Date();
    const todayDateStr = today.toISOString().split('T')[0];
    
    const todayRecord = attendanceData.find(record => {
      // Convert the record date to local date for comparison
      const recordDate = new Date(record.date);
      const recordDateStr = recordDate.toLocaleDateString('en-CA'); // YYYY-MM-DD format
      return recordDateStr === todayDateStr;
    });

    if (todayRecord) {
      setTodayStatus({
        checkedIn: !!todayRecord.checkInTime,
        checkInTime: todayRecord.checkInTime,
        canCheckOut: !!todayRecord.checkInTime && !todayRecord.checkOutTime
      });
    } else {
      setTodayStatus({
        checkedIn: false,
        canCheckOut: false
      });
    }
  };

  const handleCheckIn = async () => {
    try {
      setCheckingIn(true);
      await attendanceApi.checkIn();
      toast.success('Checked in successfully!');
      // Reload both attendance data and session status
      await Promise.all([loadAttendanceData(), loadSessionStatus()]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to check in');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setCheckingOut(true);
      await attendanceApi.checkOut();
      toast.success('Checked out successfully!');
      // Reload both attendance data and session status
      await Promise.all([loadAttendanceData(), loadSessionStatus()]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to check out');
    } finally {
      setCheckingOut(false);
    }
  };

  const generateMonthData = (): DayAttendance[] => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const today = new Date();
    
    console.log('=== Generating Month Data ===');
    console.log('Current Month:', currentMonth);
    console.log('Attendance Data Count:', attendanceData.length);
    console.log('Sample attendance records:', attendanceData.slice(0, 3));
    
    return eachDayOfInterval({ start, end }).map((date) => {
      const dayOfWeek = getDay(date);
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isFuture = date > today;
      const dateStr = date.toLocaleDateString('en-CA'); // YYYY-MM-DD format
      
      const record = attendanceData.find(r => {
        const recordDate = new Date(r.date);
        const recordDateStr = recordDate.toLocaleDateString('en-CA');
        const matches = recordDateStr === dateStr;
        
        // Debug first few matches
        if (attendanceData.indexOf(r) < 3) {
          console.log(`Comparing: ${dateStr} === ${recordDateStr} ? ${matches} (status: ${r.status})`);
        }
        
        return matches;
      });
      
      let status: DayAttendance['status'];
      // Priority: record status > future > weekend > no-data
      if (record) {
        // If there's a record, use its status (even for weekends/future)
        status = record.status;
      } else if (isFuture) {
        status = 'future';
      } else if (isWeekend) {
        status = 'weekend';
      } else {
        status = 'no-data';
      }
      
      return {
        date,
        record,
        status,
        checkIn: record?.checkInTime ? format(new Date(record.checkInTime), 'h:mm a') : undefined,
        checkOut: record?.checkOutTime ? format(new Date(record.checkOutTime), 'h:mm a') : undefined,
        workHours: record?.workingHours,
        isLate: record?.isLate
      };
    });
  };

  const monthData = generateMonthData();
  const firstDayOfMonth = getDay(startOfMonth(currentMonth));
  
  const stats = summary || {
    totalDays: 0,
    presentDays: 0,
    absentDays: 0,
    lateDays: 0,
    holidayDays: 0,
    leaveDays: 0
  };
  
  const totalWorkDays = stats.totalDays;
  const attendanceRate = totalWorkDays > 0 
    ? Math.round((stats.presentDays / totalWorkDays) * 100) 
    : 0;

  const loadEmployeesOnLeave = async (date: Date) => {
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const response = await attendanceApi.getEmployeesOnLeave(dateStr);
      setEmployeesOnLeave(response.data.data || []);
    } catch (error) {
      console.error('Failed to load employees on leave:', error);
      setEmployeesOnLeave([]);
    }
  };

  const handleDayClick = (day: DayAttendance) => {
    setSelectedDay(day);
    loadEmployeesOnLeave(day.date);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Attendance</h1>
            <p className="text-gray-600 mt-1">Track your daily attendance and work hours</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className={`grid w-full ${canAccessTeam ? 'max-w-2xl grid-cols-3' : 'max-w-lg grid-cols-2'}`}>
            <TabsTrigger value="personal" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Classic View
            </TabsTrigger>
            <TabsTrigger value="enhanced" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Enhanced View
            </TabsTrigger>
            {canAccessTeam && (
              <TabsTrigger value="team" className="flex items-center gap-2">
                <UserCheck className="h-4 w-4" />
                {isHR ? 'Company' : 'Team'} View
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="personal" className="space-y-6">
            {renderPersonalAttendance()}
          </TabsContent>

          <TabsContent value="enhanced" className="space-y-6">
            <EnhancedAttendance />
          </TabsContent>

          {canAccessTeam && (
            <TabsContent value="team" className="space-y-6">
              <TeamAttendanceView isHR={isHR} />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );

  function renderPersonalAttendance() {
    if (loading) {
      return (
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-20 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      );
    }

    return (
      <>
        {/* Holiday Notice */}
        {todayHoliday.isHoliday && (
          <div className="mb-6 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-300 rounded-xl p-6 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Calendar className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-blue-900">Today is a Holiday! 🎉</h3>
                <p className="text-blue-700 font-medium mt-1">{todayHoliday.holidayName}</p>
                <p className="text-blue-600 text-sm mt-1">Attendance marking is disabled for holidays. Enjoy your day off!</p>
              </div>
            </div>
          </div>
        )}

        {/* Check In/Out Buttons */}
        {!todayHoliday.isHoliday && (
          <div className="flex justify-end mb-6">
            <div className="flex gap-3">
              {sessionStatus.hasActiveSession ? (
                <button
                  onClick={handleCheckOut}
                  disabled={checkingOut}
                  className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-3 rounded-xl hover:from-red-700 hover:to-red-800 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
                >
                  <LogOut className="h-5 w-5" />
                  {checkingOut ? 'Checking Out...' : 'Check Out'}
                </button>
              ) : (
                <button
                  onClick={handleCheckIn}
                  disabled={checkingIn}
                  className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-xl hover:from-green-700 hover:to-green-800 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
                >
                  <LogIn className="h-5 w-5" />
                  {checkingIn ? 'Checking In...' : 'Check In'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Today's Status */}
        {sessionStatus.hasActiveSession && sessionStatus.activeSession && (
          <div className="mb-8 bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Active Session</h3>
                <p className="text-gray-600">
                  {sessionStatus.activeSession.sessionType.toLowerCase()} session started at {format(new Date(sessionStatus.activeSession.checkInTime), 'h:mm a')}
                  {sessionStatus.activeSession.duration && ` • ${Math.floor(sessionStatus.activeSession.duration * 60)} minutes`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-teal-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{attendanceRate}%</p>
                <p className="text-sm text-gray-600">Attendance Rate</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{stats.presentDays}</p>
              <p className="text-sm text-gray-600">Present</p>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg">
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">{stats.lateDays}</p>
              <p className="text-sm text-gray-600">Late</p>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg">
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">{stats.absentDays}</p>
              <p className="text-sm text-gray-600">Absent</p>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{stats.holidayDays}</p>
              <p className="text-sm text-gray-600">Holidays</p>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg">
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">{stats.leaveDays}</p>
              <p className="text-sm text-gray-600">Leave</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <div className="lg:col-span-2 bg-white/70 backdrop-blur-sm rounded-xl border border-white/20 shadow-lg">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-teal-600" />
                  <h2 className="text-xl font-semibold text-gray-900">
                    {format(currentMonth, 'MMMM yyyy')}
                  </h2>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="p-6">
              {/* Day Names */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div
                    key={day}
                    className="text-center text-sm font-medium text-gray-600 py-2"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1">
                {/* Empty cells for days before the first of the month */}
                {Array.from({ length: firstDayOfMonth }).map((_, index) => (
                  <div key={`empty-${index}`} className="aspect-square" />
                ))}

                {/* Days of the month */}
                {monthData.map((day, index) => {
                  const config = statusConfig[day.status];
                  const isSelected = selectedDay?.date.toDateString() === day.date.toDateString();
                  
                  return (
                    <motion.button
                      key={day.date.toISOString()}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: index * 0.01 }}
                      onClick={() => handleDayClick(day)}
                      className={cn(
                        'aspect-square rounded-lg flex flex-col items-center justify-center gap-1 transition-all border border-transparent hover:border-teal-300 hover:bg-teal-50',
                        isToday(day.date) && 'ring-2 ring-teal-500 ring-offset-2',
                        isSelected && 'border-teal-500 bg-teal-50'
                      )}
                    >
                      <span
                        className={cn(
                          'text-sm font-medium',
                          isToday(day.date) ? 'text-teal-600' : 'text-gray-900'
                        )}
                      >
                        {format(day.date, 'd')}
                      </span>
                      <div className={cn('w-2 h-2 rounded-full', config.bg)} />
                      {day.isLate && (
                        <AlertCircle className="w-3 h-3 text-orange-500" />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-gray-200">
                {Object.entries(statusConfig)
                  .filter(([key]) => key !== 'future' && key !== 'no-data')
                  .map(([key, config]) => (
                    <div key={key} className="flex items-center gap-2">
                      <div className={cn('w-3 h-3 rounded-full', config.bg)} />
                      <span className="text-sm text-gray-600">{config.label}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Selected Day Details */}
          <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/20 shadow-lg h-fit">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-teal-600" />
                <h3 className="text-xl font-semibold text-gray-900">Day Details</h3>
              </div>
            </div>
            
            <div className="p-6">
              {selectedDay ? (
                <div className="space-y-4">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-lg font-semibold text-gray-900">
                      {format(selectedDay.date, 'EEEE')}
                    </p>
                    <p className="text-sm text-gray-600">
                      {format(selectedDay.date, 'MMMM d, yyyy')}
                    </p>
                  </div>

                  <div className="flex justify-center">
                    <span
                      className={cn(
                        'px-4 py-2 rounded-full text-sm font-medium text-white',
                        statusConfig[selectedDay.status].bg
                      )}
                    >
                      {statusConfig[selectedDay.status].label}
                      {selectedDay.isLate && ' (Late)'}
                    </span>
                  </div>

                  {/* Holiday Name Display */}
                  {selectedDay.status === 'HOLIDAY' && selectedDay.record?.holidayName && (
                    <div className="flex justify-center">
                      <div className="px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-gray-600 text-center mb-1">Holiday</p>
                        <p className="text-base font-semibold text-blue-700 text-center">
                          {selectedDay.record.holidayName}
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedDay.checkIn && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                        <span className="text-sm text-gray-600">Check In</span>
                        <span className="font-medium text-green-700">{selectedDay.checkIn}</span>
                      </div>
                      
                      {selectedDay.checkOut && (
                        <div className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg">
                          <span className="text-sm text-gray-600">Check Out</span>
                          <span className="font-medium text-red-700">{selectedDay.checkOut}</span>
                        </div>
                      )}
                      
                      {selectedDay.workHours && (
                        <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <span className="text-sm text-gray-600">Work Hours</span>
                          <span className="font-medium text-blue-700">{selectedDay.workHours}h</span>
                        </div>
                      )}
                    </div>
                  )}

                  {employeesOnLeave.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">On Leave Today</h4>
                      <div className="space-y-2">
                        {employeesOnLeave.map(emp => (
                          <div key={emp.id} className="flex items-center gap-2 p-2 bg-orange-50 border border-orange-200 rounded-lg">
                            <User className="w-4 h-4 text-orange-600" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">{emp.name}</p>
                              {emp.jobTitle && (
                                <p className="text-xs text-gray-600">{emp.jobTitle}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Select a day to view details</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }
}
