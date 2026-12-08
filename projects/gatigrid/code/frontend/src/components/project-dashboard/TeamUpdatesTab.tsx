import { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { FileText, Calendar, User, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { projectManagementApi, projectApi } from '@/lib/api';

interface DailyUpdate {
  id: string;
  date: string;
  message: string;
  member: {
    id: string;
    user: {
      firstName: string;
      lastName: string;
      email: string;
    };
  };
  createdAt: string;
  updatedAt: string;
}

interface TeamUpdatesTabProps {
  projectId: string;
}

export function TeamUpdatesTab({ projectId }: TeamUpdatesTabProps) {
  const [updates, setUpdates] = useState<DailyUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    loadTeamUpdates();
  }, [projectId]);

  const loadTeamUpdates = async () => {
    try {
      setLoading(true);
      const response = await projectManagementApi.getAllDailyUpdates(projectId);
      setUpdates(response.data || []);
    } catch (error: any) {
      console.error('Failed to load team updates:', error);
      toast({
        title: 'Error',
        description: 'Failed to load team updates.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const filteredUpdates = updates.filter(update => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const memberName = `${update.member.user.firstName} ${update.member.user.lastName}`.toLowerCase();
    return memberName.includes(query) || update.message.toLowerCase().includes(query);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <Card className="border border-border/50">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search updates by member name or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Updates List */}
      <Card className="border border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            All Team Updates ({filteredUpdates.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredUpdates.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <FileText className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {searchQuery ? 'No updates match your search' : 'No team updates yet'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredUpdates
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((update) => (
                  <div
                    key={update.id}
                    className="p-4 rounded-lg border border-border/50 bg-card/50 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {getInitials(update.member.user.firstName, update.member.user.lastName)}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">
                            {update.member.user.firstName} {update.member.user.lastName}
                          </h4>
                          <span className="text-xs text-muted-foreground">
                            {format(parseISO(update.date), 'MMM d, yyyy')}
                          </span>
                        </div>
                        
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {update.message}
                        </p>
                        
                        <div className="text-xs text-muted-foreground mt-2">
                          {update.createdAt !== update.updatedAt && 'Edited • '}
                          {format(parseISO(update.updatedAt), 'h:mm a')}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
