import { useState, useEffect } from 'react';
import { Calendar, Download, Loader2, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { holidayApi } from '@/lib/api';

interface HolidayData {
  name: string;
  date: string;
}

interface FlexibleHolidayImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
  existingHolidays: Array<{ name: string; date: string }>;
}

export default function FlexibleHolidayImportModal({
  open,
  onOpenChange,
  onImportComplete,
  existingHolidays
}: FlexibleHolidayImportModalProps) {
  const { toast } = useToast();
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [holidays, setHolidays] = useState<HolidayData[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  // Load available years when modal opens
  useEffect(() => {
    if (open) {
      loadAvailableYears();
    }
  }, [open]);

  // Load holidays when year is selected
  useEffect(() => {
    if (selectedYear) {
      loadHolidaysForYear(selectedYear);
    }
  }, [selectedYear]);

  const loadAvailableYears = async () => {
    try {
      setLoading(true);
      const response = await holidayApi.getAvailableYears();
      const years = response.data || [];
      setAvailableYears(years);
      
      // Auto-select the current or next year
      const currentYear = new Date().getFullYear();
      const defaultYear = years.find(y => y >= currentYear) || years[0];
      if (defaultYear) {
        setSelectedYear(defaultYear);
      }
    } catch (error) {
      console.error('Failed to load available years:', error);
      toast({
        title: 'Error',
        description: 'Failed to load available years. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadHolidaysForYear = async (year: number) => {
    try {
      setLoading(true);
      const response = await holidayApi.getHolidaysForYear(year);
      setHolidays(response.data || []);
    } catch (error) {
      console.error(`Failed to load holidays for ${year}:`, error);
      toast({
        title: 'Error',
        description: `Failed to load holidays for ${year}. Please try again.`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImportAll = async () => {
    if (!selectedYear || holidays.length === 0) return;

    try {
      setImporting(true);
      const response = await holidayApi.bulkImport(holidays);
      
      toast({
        title: 'Import Successful',
        description: `${response.data.imported} holidays imported successfully for ${selectedYear}.`,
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

  if (loading && !selectedYear) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-2">Loading available years...</span>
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
            Import Indian Holidays
          </DialogTitle>
          <DialogDescription>
            Import all major Indian holidays to your company calendar. 
            Select a year to see available holidays for that year.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Year Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Year</label>
            <Select
              value={selectedYear?.toString() || ''}
              onValueChange={(value) => setSelectedYear(parseInt(value, 10))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose a year" />
              </SelectTrigger>
              <SelectContent>
                {availableYears.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Holiday Count */}
          {selectedYear && (
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{holidays.length}</p>
              <p className="text-sm text-muted-foreground">
                Indian holidays available for {selectedYear}
              </p>
            </div>
          )}

          {/* Holiday Preview */}
          {holidays.length > 0 && (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {holidays.slice(0, 10).map((holiday) => (
                <div key={`${holiday.name}-${holiday.date}`} className="flex justify-between items-center p-2 bg-muted/30 rounded">
                  <span className="text-sm font-medium">{holiday.name}</span>
                  <span className="text-xs text-muted-foreground">{holiday.date}</span>
                </div>
              ))}
              {holidays.length > 10 && (
                <p className="text-xs text-muted-foreground text-center">
                  ...and {holidays.length - 10} more holidays
                </p>
              )}
            </div>
          )}

          {loading && selectedYear && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="ml-2">Loading holidays for {selectedYear}...</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleImportAll}
            disabled={importing || holidays.length === 0 || !selectedYear}
            className="bg-primary hover:bg-primary/90"
          >
            {importing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Download className="w-4 h-4 mr-2" />
            Import {selectedYear} Holidays
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}