import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Calendar, Gift, Star, Trash2, Edit, Loader2, Download } from 'lucide-react';
import { format, parseISO, isAfter, isBefore } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { holidayApi } from '@/lib/api';
import FlexibleHolidayImportModal from '@/components/holidays/FlexibleHolidayImportModal';
import CSVImportModal from '@/components/holidays/CSVImportModal';
import type { Holiday } from '@/types/hrms';

export default function Holidays() {
  const { hasRole } = useAuth();
  const { toast } = useToast();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCSVImportModalOpen, setIsCSVImportModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    date: '',
  });

  const isAdmin = hasRole('SUPER_ADMIN', 'ADMIN', 'HR');
  const today = new Date();

  // Load holidays from backend
  useEffect(() => {
    loadHolidays();
  }, []);

  const loadHolidays = async () => {
    try {
      setLoading(true);
      const response = await holidayApi.getAll();
      setHolidays(response.data || []);
    } catch (error) {
      console.error('Failed to load holidays:', error);
      toast({
        title: 'Error',
        description: 'Failed to load holidays. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const upcomingHolidays = holidays
    .filter((h) => isAfter(parseISO(h.date), today))
    .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());

  const pastHolidays = holidays
    .filter((h) => isBefore(parseISO(h.date), today))
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.date) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await holidayApi.create({
        name: formData.name.trim(),
        date: formData.date,
      });

      toast({
        title: 'Holiday Added',
        description: 'The holiday has been added successfully.',
      });
      
      setIsDialogOpen(false);
      setFormData({ name: '', date: '' });
      loadHolidays(); // Reload holidays
    } catch (error: any) {
      console.error('Failed to add holiday:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to add holiday. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteHoliday = async (holidayId: string, holidayName: string) => {
    if (!confirm(`Are you sure you want to delete "${holidayName}"? This will remove it from the system and attendance records.`)) {
      return;
    }

    try {
      await holidayApi.delete(holidayId);
      
      toast({
        title: 'Holiday Deleted',
        description: `${holidayName} has been removed successfully.`,
      });
      
      loadHolidays(); // Reload holidays
    } catch (error: any) {
      console.error('Failed to delete holiday:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to delete holiday. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleImportComplete = () => {
    loadHolidays(); // Reload holidays after import
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-2">Loading holidays...</span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Holiday Calendar</h1>
          <p className="text-muted-foreground">Company holidays for {new Date().getFullYear()}</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button
              onClick={() => setIsCSVImportModalOpen(true)}
              variant="outline"
              className="border-blue-200 hover:bg-blue-50"
            >
              <Download className="w-4 h-4 mr-2" />
              Import CSV
            </Button>
            <Button
              onClick={() => setIsImportModalOpen(true)}
              variant="outline"
              className="border-primary/20 hover:bg-primary/5"
            >
              <Download className="w-4 h-4 mr-2" />
              Import Indian Holidays
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-primary to-primary/90 shadow-glow-teal">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Holiday
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-heading">Add New Holiday</DialogTitle>
                  <DialogDescription>
                    Create a new company holiday that will be visible to all employees.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddHoliday} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Holiday Name *</Label>
                    <Input 
                      id="name"
                      placeholder="e.g., Company Anniversary" 
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date">Date *</Label>
                    <Input 
                      id="date"
                      type="date" 
                      value={formData.date}
                      onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setIsDialogOpen(false);
                        setFormData({ name: '', date: '' });
                      }}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Adding...
                        </>
                      ) : (
                        'Add Holiday'
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      {/* Import Modals */}
      <FlexibleHolidayImportModal
        open={isImportModalOpen}
        onOpenChange={setIsImportModalOpen}
        onImportComplete={handleImportComplete}
        existingHolidays={holidays.map(h => ({ name: h.name, date: h.date }))}
      />

      <CSVImportModal
        open={isCSVImportModalOpen}
        onOpenChange={setIsCSVImportModalOpen}
        onImportComplete={handleImportComplete}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Calendar className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{holidays.length}</p>
              <p className="text-xs text-muted-foreground">Total Holidays</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success/10">
              <Gift className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{upcomingHolidays.length}</p>
              <p className="text-xs text-muted-foreground">Upcoming</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary/10">
              <Star className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {holidays.length}
              </p>
              <p className="text-xs text-muted-foreground">All Holidays</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-warning/10">
              <Calendar className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {pastHolidays.length}
              </p>
              <p className="text-xs text-muted-foreground">Past</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Holidays */}
      <div className="space-y-4">
        <h2 className="text-lg font-heading font-semibold flex items-center gap-2">
          <Gift className="w-5 h-5 text-primary" />
          Upcoming Holidays
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {upcomingHolidays.map((holiday, index) => (
            <motion.div
              key={holiday.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -2 }}
            >
              <Card className="border border-border/50 shadow-card hover:shadow-elevated transition-all h-full overflow-hidden">
                <CardContent className="p-0">
                  <div className="h-2 bg-primary" />
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-4">
                        <div className="flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-primary/10 to-secondary/10 text-primary">
                          <span className="text-xs font-medium">
                            {format(parseISO(holiday.date), 'MMM')}
                          </span>
                          <span className="text-xl font-bold leading-none">
                            {format(parseISO(holiday.date), 'd')}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">{holiday.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {format(parseISO(holiday.date), 'EEEE, yyyy')}
                          </p>
                        </div>
                      </div>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteHoliday(holiday.id, holiday.name)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Past Holidays */}
      {pastHolidays.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-heading font-semibold text-muted-foreground flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Past Holidays
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {pastHolidays.map((holiday, index) => (
              <motion.div
                key={holiday.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.03 }}
              >
                <Card className="border border-border/30 bg-muted/30">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="text-center min-w-[40px]">
                          <p className="text-xs text-muted-foreground">
                            {format(parseISO(holiday.date), 'MMM')}
                          </p>
                          <p className="text-lg font-bold text-muted-foreground">
                            {format(parseISO(holiday.date), 'd')}
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-muted-foreground">{holiday.name}</p>
                        </div>
                      </div>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteHoliday(holiday.id, holiday.name)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
