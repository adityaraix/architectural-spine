import React, { useState } from 'react';
import { Users, Calendar, List } from 'lucide-react';
import { TeamLeaveCalendar } from '@/components/leaves/TeamLeaveCalendar';

export function TeamLeaves() {
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedLeaves, setSelectedLeaves] = useState<any[]>([]);

  const handleDateClick = (date: Date, leaves: any[]) => {
    setSelectedDate(date);
    setSelectedLeaves(leaves);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <Users className="h-8 w-8 text-teal-600" />
                Team Leaves
              </h1>
              <p className="text-gray-600 mt-1">View and manage your team's leave schedule</p>
            </div>
            
            {/* View Toggle */}
            <div className="flex gap-2 bg-white rounded-lg p-1 border border-gray-200">
              <button
                onClick={() => setView('calendar')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                  view === 'calendar'
                    ? 'bg-teal-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Calendar className="h-4 w-4" />
                Calendar
              </button>
              <button
                onClick={() => setView('list')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md transition-colors ${
                  view === 'list'
                    ? 'bg-teal-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <List className="h-4 w-4" />
                List
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {view === 'calendar' ? (
          <TeamLeaveCalendar onDateClick={handleDateClick} />
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Team Leave List</h2>
            <p className="text-gray-600">List view coming soon...</p>
          </div>
        )}

        {/* Selected Date Details Modal */}
        {selectedDate && selectedLeaves.length > 0 && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  Leaves on {selectedDate.toLocaleDateString()}
                </h2>
              </div>
              <div className="p-6 space-y-3">
                {selectedLeaves.map((leave, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{leave.employeeName}</h3>
                      <span
                        className="text-xs px-2 py-1 rounded-full"
                        style={{
                          backgroundColor: leave.colorCode ? `${leave.colorCode}20` : '#e0f2fe',
                          color: leave.colorCode || '#0369a1'
                        }}
                      >
                        {leave.leaveTypeCode}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600">
                      {leave.leaveType}
                      {leave.halfDayType !== 'NONE' && (
                        <span className="ml-2 text-xs">
                          ({leave.halfDayType === 'FIRST_HALF' ? 'First Half' : 'Second Half'})
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-6 border-t border-gray-200">
                <button
                  onClick={() => {
                    setSelectedDate(null);
                    setSelectedLeaves([]);
                  }}
                  className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TeamLeaves;
