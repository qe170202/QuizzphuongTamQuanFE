import React from 'react';
import { Clock, MapPin, Users, Tag } from 'lucide-react';
import type { WorkSchedule } from '../types';

interface ScheduleCardProps {
  schedule: WorkSchedule;
  onClick?: (schedule: WorkSchedule) => void;
}

const SESSION_COLORS: Record<string, string> = {
  'Sáng':    'border-amber-400 bg-amber-50 text-amber-800',
  'Chiều':   'border-sky-400 bg-sky-50 text-sky-800',
  'Tối':     'border-violet-400 bg-violet-50 text-violet-800',
  'Cả ngày': 'border-emerald-400 bg-emerald-50 text-emerald-800',
};

const STATUS_BADGE: Record<string, string> = {
  'Scheduled': 'bg-yellow-100 text-yellow-800',
  'Completed': 'bg-green-100 text-green-800',
  'Cancelled': 'bg-gray-100 text-gray-600',
};
const STATUS_LABELS: Record<string, string> = {
  'Scheduled': 'Dự kiến',
  'Completed': 'Đã xong',
  'Cancelled': 'Đã hủy',
};

export default function ScheduleCard({ schedule, onClick }: ScheduleCardProps) {
  const colorClass = SESSION_COLORS[schedule.session] ?? 'border-gray-300 bg-gray-50 text-gray-700';
  const timeStr = schedule.startTime ? schedule.startTime.substring(0, 5) : '';

  return (
    <div
      onClick={() => onClick && onClick(schedule)}
      className={`border-l-4 rounded-r-lg p-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer mb-2 ${colorClass}`}
    >
      {/* Session + time */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wide opacity-70">
          {schedule.session}{timeStr ? ` · ${timeStr}` : ''}
        </span>
        <span className={`px-1.5 py-0.5 text-[10px] rounded-full ${STATUS_BADGE[schedule.status] ?? 'bg-gray-100 text-gray-600'}`}>
          {STATUS_LABELS[schedule.status] ?? schedule.status}
        </span>
      </div>

      {/* Content */}
      <h4 className="font-semibold text-sm line-clamp-2 mb-2" title={schedule.content}>
        {schedule.content}
      </h4>

      {/* Details */}
      <div className="space-y-0.5 text-xs opacity-80">
        {schedule.chairman && (
          <div className="flex items-center gap-1.5">
            <Users className="w-3 h-3 shrink-0" />
            <span className="line-clamp-1">{schedule.chairman}</span>
          </div>
        )}
        {schedule.location && (
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="line-clamp-1">{schedule.location}</span>
          </div>
        )}
        {schedule.departmentName && (
          <div className="flex items-center gap-1.5">
            <Tag className="w-3 h-3 shrink-0" />
            <span className="line-clamp-1">{schedule.departmentName}</span>
          </div>
        )}
      </div>
    </div>
  );
}
