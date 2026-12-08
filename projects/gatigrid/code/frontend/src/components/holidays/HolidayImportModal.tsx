import { useState, useEffect } from 'react';
import { Calendar, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { holidayApi } from '@/lib/api';

interface HolidayData {
  name: string;
  date: string;
}

interface HolidayImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
  existingHolidays: Array<{ name: string; date: string }>;
}

export default function HolidayImportModal({
  open,
  onOpenChange,
  onImportComplete,
  existingHolidays
}: HolidayImportModalProps) {
  const { toast } = useToast();
  const [holidays2026, setHolidays2026] = useState<HolidayData[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  // Load 2026 holidays when modal opens
  useEffect(() => {
    if (open) {
      loadHolidays2026();
    }
  }, [open]);

  const loadHolidays2026 = async () => {
    try {
      setLoading(true);
      const response = await holidayApi.get2026Holidays();
      setHolidays2026(response.data || []);
    } catch (error) {
      console.error('Failed to load 2026 holidays:', error);
      toast({
        title: 'Error',
        description: 'Failed to load 2026 holidays. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle import all holidays
  const handleImportAll = async () => {
    try {
      setImporting(true);
      const response = await holidayApi.bulkImport(holidays2026);
      
      toast({
        title: 'Import Successful',
        description: `${response.data.imported} holidays imported successfully.`,
      });

      onImportComplete();
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to import holidays:', error);
      toast({
        title: 'Import Failed',
        description: 'Failed to import holidays. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setImporting(false);
    }
  };

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-2">Loading 2026 holidays...</span>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Import 2026 Holidays
          </DialogTitle>
          <DialogDescription>
            Import all major 2026 Indian holidays to your company calendar. 
            This includes national holidays, Hindu festivals, Islamic festivals, Christian festivals, and regional celebrations.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">{holidays2026.length}</p>
            <p className="text-sm text-muted-foreground">Holidays available for import</p>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {holidays2026.slice(0, 10).map((holiday) => (
              <div key={`${holiday.name}-${holiday.date}`} className="flex justify-between items-center p-2 bg-muted/30 rounded">
                <span className="text-sm font-medium">{holiday.name}</span>
                <span className="text-xs text-muted-foreground">{holiday.date}</span>
              </div>
            ))}
            {holidays2026.length > 10 && (
              <p className="text-xs text-muted-foreground text-center">
                ...and {holidays2026.length - 10} more holidays
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleImportAll}
            disabled={importing || holidays2026.length === 0}
            className="bg-primary hover:bg-primary/90"
          >
            {importing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Download className="w-4 h-4 mr-2" />
            Import All Holidays
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}