import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  Clock, 
  Users,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Search,
  RefreshCw
} from 'lucide-react';
import { format, addDays, subDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { attendanceApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface TeamMember {
  memberId: string;
  employee: {
    name: string;
    email: string;
    jobTitle?: string;
    department?: string;
  };
  attendance: {
    checkInTime?: string;
    checkOutTime?: string;
    status: 'PRESENT' | 'ABSENT' | 'HOLIDAY' | 'LEAVE';
    isLate: boolean;
    workingHours?: string;
  } | null;
}

interface TeamAttendanceData {
  date: string;
  teamAttendance: TeamMember[];
  summary: {
    totalMembers: number;
    present: number;
    absent: number;
    late: number;
  };
}

const statusConfig = {
  PRESENT: { bg: 'bg-green-100', text: 'text-green-800', label: 'Present' },
  ABSENT: { bg: 'bg-red-100', text: 'text-red-800', label: 'Absent' },
  HOLIDAY: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Holiday' },
  LEAVE: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'On Leave' },
};

interface TeamAttendanceViewProps {
  isHR?: boolean;
}

export default function TeamAttendanceView({ isHR = false }: TeamAttendanceViewProps) {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [teamData, setTeamData] = useState<TeamAttendanceData | null>(null);
  const [allAttendanceData, setAllAttendanceData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadAttendanceData();
  }, [selectedDate, isHR]);

  // Auto-refresh every 30 seconds to show real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      loadAttendanceData();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [selectedDate, isHR]);

  const loadAttendanceData = async () => {
    try {
      setLoading(true);
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      
      if (isHR) {
        // HR can see all company attendance
        const response = await attendanceApi.getAllAttendance({ date: dateStr });
        setAllAttendanceData(response.data);
      } else {
        // Managers can see their team attendance
        const response = await attendanceApi.getTeamAttendance(dateStr);
        setTeamData(response.data);
      }
    } catch (error) {
      console.error('Failed to load team attendance:', error);
      toast.error('Failed to load team attendance');
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousDay = () => {
    setSelectedDate(subDays(selectedDate, 1));
  };

  const handleNextDay = () => {
    setSelectedDate(addDays(selectedDate, 1));
  };

  const handleToday = () => {
    setSelectedDate(new Date());
  };

  const getFilteredData = () => {
    const data = isHR ? allAttendanceData : teamData;
    if (!data) return [];

    const members = isHR ? data.attendance : data.teamAttendance;
    
    return members.filter((member: TeamMember) => {
      const matchesSearch = member.employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           member.employee.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || 
                           (member.attendance?.status === statusFilter) ||
                           (statusFilter === 'ABSENT' && !member.attendance);
      
      return matchesSearch && matchesStatus;
    });
  };

  const filteredMembers = getFilteredData();
  const data = isHR ? allAttendanceData : teamData;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-20 bg-gray-200 rounded-xl"></div>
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {isHR ? 'Company Attendance' : 'Team Attendance'}
          </h2>
          <p className="text-gray-600">
            {isHR ? 'Monitor attendance across the entire company' : 'Monitor your team\'s daily attendance'}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => loadAttendanceData()}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handlePreviousDay}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={handleToday} className="min-w-[120px]">
            {format(selectedDate, 'MMM d, yyyy')}
          </Button>
          <Button variant="outline" size="sm" onClick={handleNextDay}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {data.summary.totalMembers || data.summary.totalEmployees}
                  </p>
                  <p className="text-sm text-gray-600">Total {isHR ? 'Employees' : 'Members'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{data.summary.present}</p>
                <p className="text-sm text-gray-600">Present</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">{data.summary.absent}</p>
                <p className="text-sm text-gray-600">Absent</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">{data.summary.late}</p>
                <p className="text-sm text-gray-600">Late</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PRESENT">Present</SelectItem>
            <SelectItem value="ABSENT">Absent</SelectItem>
            <SelectItem value="LEAVE">On Leave</SelectItem>
            <SelectItem value="HOLIDAY">Holiday</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Attendance List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Attendance Details - {format(selectedDate, 'EEEE, MMMM d, yyyy')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredMembers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No {isHR ? 'employees' : 'team members'} found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMembers.map((member: TeamMember, index: number) => {
                const attendance = member.attendance;
                const status = attendance?.status || 'ABSENT';
                const config = statusConfig[status as keyof typeof statusConfig];
                
                return (
                  <motion.div
                    key={member.memberId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {member.employee.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{member.employee.name}</h4>
                        <p className="text-sm text-gray-600">
                          {member.employee.jobTitle}
                          {member.employee.department && ` • ${member.employee.department}`}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <span className={cn('px-3 py-1 rounded-full text-xs font-medium', config.bg, config.text)}>
                        {config.label}
                        {attendance?.isLate && ' (Late)'}
                      </span>
                      
                      {attendance?.checkInTime && (
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-900">
                            {format(new Date(attendance.checkInTime), 'h:mm a')}
                          </p>
                          {attendance.checkOutTime && (
                            <p className="text-xs text-gray-600">
                              Out: {format(new Date(attendance.checkOutTime), 'h:mm a')}
                            </p>
                          )}
                          {attendance.workingHours && (
                            <p className="text-xs text-blue-600">
                              {attendance.workingHours}h worked
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}