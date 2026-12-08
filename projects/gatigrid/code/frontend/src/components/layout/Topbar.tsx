import { useLocation } from 'react-router-dom';
import { Bell, Search, ChevronRight, Home } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const routeNames: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/leaves': 'Leave Management',
  '/attendance': 'Attendance',
  '/holidays': 'Holidays',
  '/projects': 'Projects',
  '/tickets': 'Tickets',
  '/employees': 'Employees',
  '/settings': 'Settings',
};

export function Topbar() {
  const location = useLocation();
  const currentRoute = routeNames[location.pathname] || 'Dashboard';

  const notifications = [
    { id: 1, title: 'Leave request approved', time: '5 min ago', unread: true },
    { id: 2, title: 'New ticket assigned', time: '1 hour ago', unread: true },
    { id: 3, title: 'Team meeting reminder', time: '2 hours ago', unread: false },
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-0 z-40 flex items-center justify-between h-16 px-6 bg-background/80 backdrop-blur-md border-b border-border"
    >
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-sm">
        <Home className="w-4 h-4 text-muted-foreground" />
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
        <span className="font-medium text-foreground">{currentRoute}</span>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            className="w-64 pl-9 bg-muted/50 border-transparent focus:border-primary/50 focus:bg-background"
          />
        </div>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center w-4 h-4 text-[10px] font-bold text-primary-foreground bg-primary rounded-full">
                  {unreadCount}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <h3 className="font-semibold">Notifications</h3>
              <Badge variant="secondary" className="text-xs">
                {unreadCount} new
              </Badge>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.map((notification) => (
                <DropdownMenuItem
                  key={notification.id}
                  className={cn(
                    'flex flex-col items-start gap-1 p-4 cursor-pointer',
                    notification.unread && 'bg-primary/5'
                  )}
                >
                  <div className="flex items-center gap-2">
                    {notification.unread && (
                      <span className="w-2 h-2 rounded-full bg-primary" />
                    )}
                    <span className="font-medium text-sm">{notification.title}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{notification.time}</span>
                </DropdownMenuItem>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.header>
  );
}
