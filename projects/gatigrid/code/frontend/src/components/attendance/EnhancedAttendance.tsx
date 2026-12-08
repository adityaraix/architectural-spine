import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  Play, 
  Square, 
  Coffee, 
  Utensils,
  Timer,
  TrendingUp,
  Calendar,
  BarChart3,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { attendanceApi } from '@/lib/api';
import { toast } from 'sonner';

interface Session {
  id: string;
  sessionType: 'WORK' | 'BREAK' | 'LUNCH';
  checkInTime: string;
  checkOutTime?: string;
  duration?: number;
  isActive: boolean;
}

interface DailySummary {
  totalSessions: number;
  grossHours: number;
  effectiveHours: number;
  breakHours: number;
  firstCheckIn?: string;
  lastCheckOut?: string;
}

interface AttendanceStatus {
  hasActiveSession: boolean;
  activeSession?: {
    id: string;
    sessionType: 'WORK' | 'BREAK' | 'LUNCH';
    checkInTime: string;
    duration: number;
  };
  todaySessions: Session[];
  dailySummary?: DailySummary;
}

const sessionConfig = {
  WORK: { 
    icon: Play, 
    color: 'bg-green-500', 
    textColor: 'text-green-600',
    label: 'Work',
    startLabel: 'Start Work',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200'
  },
  BREAK: { 
    icon: Coffee, 
    color: 'bg-orange-500', 
    textColor: 'text-orange-600',
    label: 'Break',
    startLabel: 'Start Break',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200'
  },
  LUNCH: { 
    icon: Utensils, 
    color: 'bg-blue-500', 
    textColor: 'text-blue-600',
    label: 'Lunch',
    startLabel: 'Start Lunch',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200'
  },
};

export default function EnhancedAttendance() {
  const [status, setStatus] = useState<AttendanceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [todayHoliday, setTodayHoliday] = useState<{
    isHoliday: boolean;
    holidayName?: string;
  }>({ isHoliday: false });

  useEffect(() => {
    loadCurrentStatus();
    checkIfHoliday();
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      loadCurrentStatus();
      checkIfHoliday();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkIfHoliday = async () => {
    try {
      const today = new Date();
      const month = today.getMonth() + 1;
      const year = today.getFullYear();
      const response = await attendanceApi.getMyAttendance(month, year);
      const todayDateStr = today.toISOString().split('T')[0];
      
      const todayRecord = response.data.attendance.find((record: any) => {
        const recordDate = new Date(record.date);
        const recordDateStr = recordDate.toLocaleDateString('en-CA');
        return recordDateStr === todayDateStr;
      });

      if (todayRecord && todayRecord.status === 'HOLIDAY') {
        setTodayHoliday({
          isHoliday: true,
          holidayName: todayRecord.holidayName || 'Holiday'
        });
      } else {
        setTodayHoliday({ isHoliday: false });
      }
    } catch (error) {
      console.error('Failed to check holiday status:', error);
    }
  };

  const loadCurrentStatus = async () => {
    try {
      const response = await attendanceApi.getCurrentStatus();
      setStatus(response.data);
    } catch (error) {
      console.error('Failed to load attendance status:', error);
      toast.error('Failed to load attendance status');
    } finally {
      setLoading(false);
    }
  };

  const startSession = async (sessionType: 'WORK' | 'BREAK' | 'LUNCH') => {
    try {
      setActionLoading(sessionType);
      await attendanceApi.startSession(sessionType);
      toast.success(`${sessionConfig[sessionType].label} session started!`);
      await loadCurrentStatus();
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to start ${sessionType.toLowerCase()} session`);
    } finally {
      setActionLoading(null);
    }
  };

  const endSession = async () => {
    try {
      setActionLoading('END');
      await attendanceApi.endSession();
      toast.success('Session ended successfully!');
      await loadCurrentStatus();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to end session');
    } finally {
      setActionLoading(null);
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDuration = (hours: number) => {
    const totalMinutes = Math.round(hours * 60);
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return `${hrs}h ${mins}m`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Enhanced Attendance</h2>
          <p className="text-gray-600 mt-1">Track multiple sessions with effective and gross hours</p>
        </div>
      </div>

      {/* Holiday Notice */}
      {todayHoliday.isHoliday && (
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-300 rounded-xl p-6 shadow-lg">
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

      {/* Current Status & Quick Actions */}
      {!todayHoliday.isHoliday && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Active Session */}
        <Card className="bg-white/70 backdrop-blur-sm border border-white/20 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Timer className="h-5 w-5 text-teal-600" />
              Current Session
            </CardTitle>
          </CardHeader>
          <CardContent>
            {status?.hasActiveSession && status.activeSession ? (
              <div className="space-y-3">
                <div className={`p-3 rounded-lg ${sessionConfig[status.activeSession.sessionType].bgColor} ${sessionConfig[status.activeSession.sessionType].borderColor} border`}>
                  <div className="flex items-center gap-2 mb-2">
                    {React.createElement(sessionConfig[status.activeSession.sessionType].icon, {
                      className: `h-4 w-4 ${sessionConfig[status.activeSession.sessionType].textColor}`
                    })}
                    <span className={`font-medium ${sessionConfig[status.activeSession.sessionType].textColor}`}>
                      {sessionConfig[status.activeSession.sessionType].label} Session
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Started: {formatTime(status.activeSession.checkInTime)}
                  </p>
                  <p className="text-sm text-gray-600">
                    Duration: {formatDuration(status.activeSession.duration)}
                  </p>
                </div>
                <Button
                  onClick={endSession}
                  disabled={actionLoading === 'END'}
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  <Square className="h-4 w-4 mr-2" />
                  {actionLoading === 'END' ? 'Ending...' : 'End Session'}
                </Button>
              </div>
            ) : (
              <div className="text-center py-4">
                <Clock className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                <p className="text-gray-500">No active session</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="bg-white/70 backdrop-blur-sm border border-white/20 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Play className="h-5 w-5 text-teal-600" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(['WORK', 'BREAK', 'LUNCH'] as const).map((sessionType) => (
                <Button
                  key={sessionType}
                  onClick={() => startSession(sessionType)}
                  disabled={status?.hasActiveSession || actionLoading === sessionType}
                  variant="outline"
                  className="w-full justify-start"
                >
                  {React.createElement(sessionConfig[sessionType].icon, {
                    className: `h-4 w-4 mr-2 ${sessionConfig[sessionType].textColor}`
                  })}
                  {actionLoading === sessionType 
                    ? 'Starting...' 
                    : sessionConfig[sessionType].startLabel
                  }
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Daily Summary */}
        <Card className="bg-white/70 backdrop-blur-sm border border-white/20 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="h-5 w-5 text-teal-600" />
              Today's Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {status?.dailySummary ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-600">Sessions</p>
                    <p className="font-semibold">{status.dailySummary.totalSessions}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Effective</p>
                    <p className="font-semibold text-green-600">
                      {formatDuration(status.dailySummary.effectiveHours)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Gross</p>
                    <p className="font-semibold text-blue-600">
                      {formatDuration(status.dailySummary.grossHours)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Breaks</p>
                    <p className="font-semibold text-orange-600">
                      {formatDuration(status.dailySummary.breakHours)}
                    </p>
                  </div>
                </div>
                {status.dailySummary.firstCheckIn && (
                  <div className="pt-2 border-t border-gray-200 text-xs text-gray-600">
                    <p>First check-in: {formatTime(status.dailySummary.firstCheckIn)}</p>
                    {status.dailySummary.lastCheckOut && (
                      <p>Last check-out: {formatTime(status.dailySummary.lastCheckOut)}</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <Calendar className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                <p className="text-gray-500">No sessions today</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      )}

      {/* Today's Sessions */}
      {!todayHoliday.isHoliday && (
      <Card className="bg-white/70 backdrop-blur-sm border border-white/20 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-teal-600" />
            Today's Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {status?.todaySessions && status.todaySessions.length > 0 ? (
            <div className="space-y-3">
              {status.todaySessions.map((session, index) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`p-4 rounded-lg border ${
                    session.isActive 
                      ? 'border-teal-200 bg-teal-50' 
                      : `${sessionConfig[session.sessionType].borderColor} ${sessionConfig[session.sessionType].bgColor}`
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {React.createElement(sessionConfig[session.sessionType].icon, {
                        className: `h-5 w-5 ${sessionConfig[session.sessionType].textColor}`
                      })}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {sessionConfig[session.sessionType].label}
                          </span>
                          {session.isActive && (
                            <Badge variant="secondary" className="bg-teal-100 text-teal-700">
                              Active
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">
                          {formatTime(session.checkInTime)}
                          {session.checkOutTime && ` - ${formatTime(session.checkOutTime)}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">
                        {session.duration ? formatDuration(session.duration) : 'In progress...'}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No sessions recorded today</p>
              <p className="text-sm">Start your first session above</p>
            </div>
          )}
        </CardContent>
      </Card>
      )}
    </div>
  );
}