import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, User, Calendar, Filter, Download } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { projectApi } from '@/lib/api';
import type { Project, ProjectResponse } from '@/types/hrms';

interface ResponseHistoryDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResponseHistoryDialog({
  project,
  open,
  onOpenChange,
}: ResponseHistoryDialogProps) {
  const [loading, setLoading] = useState(false);
  const [responses, setResponses] = useState<ProjectResponse[]>([]);
  const [selectedMember, setSelectedMember] = useState<string>('all');
  const [filteredResponses, setFilteredResponses] = useState<ProjectResponse[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (project && open) {
      loadAllResponses();
    }
  }, [project, open]);

  useEffect(() => {
    applyFilters();
  }, [responses, selectedMember]);

  const loadAllResponses = async () => {
    if (!project) return;

    try {
      setLoading(true);
      // Use the responses already loaded in the project
      setResponses(project.responses || []);
    } catch (error) {
      console.error('Failed to load responses:', error);
      toast({
        title: 'Error',
        description: 'Failed to load response history.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...responses];

    if (selectedMember !== 'all') {
      filtered = filtered.filter((r) => r.responderId === selectedMember);
    }

    // Sort by date descending
    filtered.sort((a, b) => 
      new Date(b.responseDate).getTime() - new Date(a.responseDate).getTime()
    );

    setFilteredResponses(filtered);
  };

  const exportResponses = () => {
    if (!project) return;

    const csvContent = [
      ['Date', 'Responder', 'Message'].join(','),
      ...filteredResponses.map((r) => [
        format(parseISO(r.responseDate), 'yyyy-MM-dd'),
        r.responder.user.firstName && r.responder.user.lastName
          ? `${r.responder.user.firstName} ${r.responder.user.lastName}`
          : r.responder.user.email,
        `"${r.message.replace(/"/g, '""')}"`, // Escape quotes
      ].join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.replace(/[^a-z0-9]/gi, '_')}_responses.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: 'Success',
      description: 'Responses exported successfully!',
    });
  };

  if (!project) return null;

  // Get unique team members who have submitted responses
  const teamMembers = Array.from(
    new Set(responses.map((r) => r.responderId))
  ).map((id) => {
    const response = responses.find((r) => r.responderId === id);
    return {
      id,
      name: response?.responder.user.firstName && response?.responder.user.lastName
        ? `${response.responder.user.firstName} ${response.responder.user.lastName}`
        : response?.responder.user.email || 'Unknown',
    };
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary">
              <MessageSquare className="w-4 h-4 text-primary-foreground" />
            </div>
            Response History - {project.title}
          </DialogTitle>
          <DialogDescription>
            View all progress updates and responses from team members
          </DialogDescription>
        </DialogHeader>

        {/* Filters and Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedMember} onValueChange={setSelectedMember}>
            <SelectTrigger className="flex-1">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter by member" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Team Members</SelectItem>
              {teamMembers.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            onClick={exportResponses}
            disabled={filteredResponses.length === 0}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="border border-border/50">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Total Responses</p>
              <p className="text-2xl font-bold">{responses.length}</p>
            </CardContent>
          </Card>

          <Card className="border border-border/50">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Active Members</p>
              <p className="text-2xl font-bold">{teamMembers.length}</p>
            </CardContent>
          </Card>

          <Card className="border border-border/50">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Filtered</p>
              <p className="text-2xl font-bold">{filteredResponses.length}</p>
            </CardContent>
          </Card>
        </div>

        {/* Response Timeline */}
        <ScrollArea className="h-[400px] pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredResponses.length > 0 ? (
            <div className="space-y-4">
              {filteredResponses.map((response, index) => (
                <motion.div
                  key={response.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="relative pl-6 pb-4 border-l-2 border-primary/20 last:border-l-0"
                >
                  {/* Timeline dot */}
                  <div className="absolute left-0 top-0 w-3 h-3 -translate-x-[7px] rounded-full bg-primary border-2 border-background" />

                  <div className="space-y-2">
                    {/* Header */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xs font-semibold">
                          {response.responder.user.firstName?.[0] || response.responder.user.email[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {response.responder.user.firstName && response.responder.user.lastName
                              ? `${response.responder.user.firstName} ${response.responder.user.lastName}`
                              : response.responder.user.email
                            }
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {response.responder.user.email}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        <Calendar className="w-3 h-3 mr-1" />
                        {format(parseISO(response.responseDate), 'MMM d, yyyy')}
                      </Badge>
                    </div>

                    {/* Message */}
                    <Card className="border border-border/50 bg-muted/30">
                      <CardContent className="p-3">
                        <p className="text-sm text-foreground whitespace-pre-wrap">
                          {response.message}
                        </p>
                      </CardContent>
                    </Card>

                    {/* Timestamp */}
                    <p className="text-xs text-muted-foreground">
                      Submitted {format(parseISO(response.createdAt), 'MMM d, yyyy h:mm a')}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="w-12 h-12 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground text-center">
                {selectedMember === 'all'
                  ? 'No responses submitted yet'
                  : 'No responses from selected member'}
              </p>
              {selectedMember !== 'all' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedMember('all')}
                  className="mt-2"
                >
                  View all responses
                </Button>
              )}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
