import { useState, useEffect } from 'react';
import { FileText, Link as LinkIcon, Save, X, Edit2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { projectManagementApi } from '@/lib/api';
import { format, parseISO } from 'date-fns';

interface ProjectResources {
  id: string;
  content: string;
  links?: Array<{ title: string; url: string }>;
  updatedBy: string;
  updater: {
    user: {
      firstName: string;
      lastName: string;
    };
  };
  updatedAt: string;
}

interface ResourcesTabProps {
  projectId: string;
  editable: boolean;
}

export function ResourcesTab({ projectId, editable }: ResourcesTabProps) {
  const [resources, setResources] = useState<ProjectResources | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState('');
  const [links, setLinks] = useState<Array<{ title: string; url: string }>>([]);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadResources();
  }, [projectId]);

  const loadResources = async () => {
    try {
      setLoading(true);
      const response = await projectManagementApi.getProjectResources(projectId);
      setResources(response.data);
      
      if (response.data) {
        setContent(response.data.content || '');
        setLinks(response.data.links || []);
      }
    } catch (error: any) {
      // 404 is expected if no resources exist yet
      if (error.response?.status !== 404) {
        console.error('Failed to load resources:', error);
        toast({
          title: 'Error',
          description: 'Failed to load project resources.',
          variant: 'destructive',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await projectManagementApi.updateProjectResources(projectId, {
        content,
        links: links.filter(l => l.title && l.url),
      });
      
      toast({
        title: 'Success',
        description: 'Resources updated successfully.',
      });
      
      setEditing(false);
      loadResources();
    } catch (error: any) {
      console.error('Failed to save resources:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save resources.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    if (resources) {
      setContent(resources.content || '');
      setLinks(resources.links || []);
    } else {
      setContent('');
      setLinks([]);
    }
  };

  const addLink = () => {
    setLinks([...links, { title: '', url: '' }]);
  };

  const updateLink = (index: number, field: 'title' | 'url', value: string) => {
    const newLinks = [...links];
    newLinks[index][field] = value;
    setLinks(newLinks);
  };

  const removeLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border border-border/50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Project Resources
            </CardTitle>
            {editable && !editing && (
              <Button onClick={() => setEditing(true)} variant="outline" size="sm">
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Content Section */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Description & Guidelines</h4>
            {editing ? (
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Add project description, guidelines, important notes..."
                rows={8}
                className="resize-none"
              />
            ) : (
              <div className="p-4 rounded-lg border border-border/50 bg-card/50 min-h-[200px]">
                {content ? (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {content}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No resources added yet
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Links Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">Useful Links</h4>
              {editing && (
                <Button onClick={addLink} variant="outline" size="sm">
                  <LinkIcon className="w-4 h-4 mr-2" />
                  Add Link
                </Button>
              )}
            </div>
            
            {editing ? (
              <div className="space-y-3">
                {links.map((link, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder="Link title"
                      value={link.title}
                      onChange={(e) => updateLink(index, 'title', e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      placeholder="https://..."
                      value={link.url}
                      onChange={(e) => updateLink(index, 'url', e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeLink(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {links.length === 0 && (
                  <p className="text-sm text-muted-foreground italic">
                    No links added yet
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {links.filter(l => l.title && l.url).length > 0 ? (
                  links.filter(l => l.title && l.url).map((link, index) => (
                    <a
                      key={index}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 p-3 rounded-lg border border-border/50 bg-card/50 hover:bg-accent transition-colors"
                    >
                      <LinkIcon className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">{link.title}</span>
                      <span className="text-xs text-muted-foreground ml-auto">
                        {new URL(link.url).hostname}
                      </span>
                    </a>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No links added yet
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {editing && (
            <div className="flex gap-2 pt-4 border-t">
              <Button onClick={handleSave} disabled={saving}>
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
              <Button onClick={handleCancel} variant="outline" disabled={saving}>
                Cancel
              </Button>
            </div>
          )}

          {/* Last Updated */}
          {resources && !editing && (
            <div className="text-xs text-muted-foreground pt-4 border-t">
              Last updated by {resources.updater.user.firstName} {resources.updater.user.lastName} on{' '}
              {format(parseISO(resources.updatedAt), 'MMM d, yyyy h:mm a')}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
