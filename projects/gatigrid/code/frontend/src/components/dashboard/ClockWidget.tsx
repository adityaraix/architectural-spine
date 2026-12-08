import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

interface ClockWidgetProps {
  checkedIn?: boolean;
  checkInTime?: string;
  onCheckIn?: () => Promise<void>;
  onCheckOut?: () => Promise<void>;
}

export function ClockWidget({
  checkedIn = false,
  checkInTime,
  onCheckIn,
  onCheckOut,
}: ClockWidgetProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleClockAction = async () => {
    setIsLoading(true);
    try {
      if (checkedIn) {
        await onCheckOut?.();
        toast({
          title: 'Checked Out Successfully',
          description: `You checked out at ${format(new Date(), 'hh:mm a')}`,
        });
      } else {
        await onCheckIn?.();
        toast({
          title: 'Checked In Successfully',
          description: `You checked in at ${format(new Date(), 'hh:mm a')}`,
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to process your request. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="overflow-hidden border border-border/50 shadow-card">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-1">Current Time</h3>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-heading font-bold text-foreground">
                {format(currentTime, 'hh:mm')}
              </span>
              <span className="text-lg font-medium text-muted-foreground">
                {format(currentTime, 'a')}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {format(currentTime, 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-primary/10">
            <Clock className="w-6 h-6 text-primary" />
          </div>
        </div>

        {checkedIn && checkInTime && (
          <div className="mb-4 p-3 rounded-lg bg-success/10 border border-success/20">
            <p className="text-sm text-success font-medium">
              ✓ Checked in at {format(new Date(checkInTime), 'hh:mm a')}
            </p>
          </div>
        )}

        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button
            onClick={handleClockAction}
            disabled={isLoading}
            className={`w-full h-14 text-lg font-semibold transition-all duration-300 ${
              checkedIn
                ? 'bg-gradient-to-r from-destructive to-destructive/80 hover:from-destructive/90 hover:to-destructive/70 shadow-[0_4px_20px_-4px_hsl(var(--destructive)/0.5)]'
                : 'clock-button'
            }`}
          >
            {isLoading ? (
              <div className="w-6 h-6 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                {checkedIn ? (
                  <LogOut className="w-5 h-5 mr-2" />
                ) : (
                  <LogIn className="w-5 h-5 mr-2" />
                )}
                {checkedIn ? 'Check Out' : 'Check In'}
              </>
            )}
          </Button>
        </motion.div>
      </CardContent>
    </Card>
  );
}
