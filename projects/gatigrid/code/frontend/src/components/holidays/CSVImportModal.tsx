import { useState, useRef } from 'react';
import { Upload, Download, FileText, AlertCircle, CheckCircle, X, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { holidayApi } from '@/lib/api';

interface CSVImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: string[];
  duplicates: string[];
  summary: {
    totalRows: number;
    validRows: number;
    invalidRows: number;
  };
}

interface CSVImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

export default function CSVImportModal({
  open,
  onOpenChange,
  onImportComplete
}: CSVImportModalProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [importResult, setImportResult] = useState<CSVImportResult | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        toast({
          title: 'Invalid File Type',
          description: 'Please select a CSV file.',
          variant: 'destructive',
        });
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: 'File Too Large',
          description: 'Please select a file smaller than 5MB.',
          variant: 'destructive',
        });
        return;
      }
      
      setSelectedFile(file);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) return;

    try {
      setImporting(true);
      const response = await holidayApi.importCSV(selectedFile);
      const result = response.data as CSVImportResult;
      
      setImportResult(result);
      
      if (result.success) {
        toast({
          title: 'Import Successful',
          description: `${result.imported} holidays imported successfully.`,
        });
        
        if (result.imported > 0) {
          onImportComplete();
        }
      } else {
        toast({
          title: 'Import Completed with Issues',
          description: `${result.imported} holidays imported, ${result.errors.length} errors occurred.`,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Failed to import CSV:', error);
      toast({
        title: 'Import Failed',
        description: error.response?.data?.message || 'Failed to import holidays from CSV.',
        variant: 'destructive',
      });
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      setDownloadingSample(true);
      const response = await holidayApi.downloadSampleCSV();
      
      // Create blob and download
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'holiday-template.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: 'Sample Downloaded',
        description: 'Holiday template CSV has been downloaded.',
      });
    } catch (error) {
      console.error('Failed to download sample:', error);
      toast({
        title: 'Download Failed',
        description: 'Failed to download sample CSV template.',
        variant: 'destructive',
      });
    } finally {
      setDownloadingSample(false);
    }
  };

  const resetModal = () => {
    setSelectedFile(null);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetModal();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            Import Holidays from CSV
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file to import multiple holidays at once. Download the template to see the required format.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* CSV Format Info */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>CSV Format:</strong> Your CSV must have columns: <code>name</code>, <code>date</code>. 
              Optional columns: <code>description</code>. Date format: YYYY-MM-DD, MM/DD/YYYY, or DD/MM/YYYY.
            </AlertDescription>
          </Alert>

          {/* Download Sample */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-medium">Download Template</p>
                <p className="text-sm text-muted-foreground">
                  Get a sample CSV file with the correct format
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={handleDownloadSample}
              disabled={downloadingSample}
            >
              {downloadingSample ? 'Downloading...' : 'Download Template'}
              <Download className="w-4 h-4 ml-2" />
            </Button>
          </div>

          {/* File Upload */}
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
              >
                <Upload className="w-4 h-4 mr-2" />
                Select CSV File
              </Button>
              
              {selectedFile && (
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedFile(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* Import Results */}
          {importResult && (
            <Card className={importResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  {importResult.success ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-600" />
                  )}
                  <h4 className="font-medium">
                    {importResult.success ? 'Import Successful' : 'Import Completed with Issues'}
                  </h4>
                </div>

                {/* Summary Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{importResult.imported}</div>
                    <div className="text-sm text-muted-foreground">Imported</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">{importResult.skipped}</div>
                    <div className="text-sm text-muted-foreground">Skipped</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{importResult.summary.validRows}</div>
                    <div className="text-sm text-muted-foreground">Valid</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{importResult.summary.invalidRows}</div>
                    <div className="text-sm text-muted-foreground">Invalid</div>
                  </div>
                </div>

                {/* Duplicates */}
                {importResult.duplicates.length > 0 && (
                  <div className="mb-4">
                    <h5 className="font-medium mb-2">Duplicates Skipped:</h5>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {importResult.duplicates.map((duplicate, index) => (
                        <div key={index} className="text-sm bg-yellow-100 p-2 rounded">
                          {duplicate}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Errors */}
                {importResult.errors.length > 0 && (
                  <div>
                    <h5 className="font-medium mb-2">Errors:</h5>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {importResult.errors.map((error, index) => (
                        <div key={index} className="text-sm bg-red-100 p-2 rounded">
                          {error}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={handleClose}>
            {importResult ? 'Close' : 'Cancel'}
          </Button>
          
          {!importResult && (
            <Button
              onClick={handleImport}
              disabled={!selectedFile || importing}
            >
              {importing ? 'Importing...' : 'Import Holidays'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}