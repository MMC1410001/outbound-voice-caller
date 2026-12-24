import { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Download, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseFile, downloadTemplate, ParseResult } from '@/lib/fileParser';
import { Recipient } from '@/types/batch';

interface FileUploadProps {
  onUpload: (recipients: Recipient[]) => void;
  maxSizeMB?: number;
}

const FileUpload = ({ onUpload, maxSizeMB = 25 }: FileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    const validTypes = [
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    const isValidType = validTypes.includes(file.type) || 
                        file.name.endsWith('.csv') || 
                        file.name.endsWith('.xlsx') ||
                        file.name.endsWith('.xls');

    if (!isValidType) {
      setParseResult({
        success: false,
        data: [],
        errors: ['Invalid file type. Please upload a CSV or Excel file.'],
        warnings: [],
      });
      return;
    }

    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      setParseResult({
        success: false,
        data: [],
        errors: [`File size exceeds ${maxSizeMB}MB limit.`],
        warnings: [],
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await parseFile(file);
      setParseResult(result);
      if (result.success && result.data.length > 0) {
        onUpload(result.data);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">Recipients</span>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{maxSizeMB}.0 MB</span>
          <span className="px-2 py-0.5 rounded bg-muted font-medium">CSV</span>
          <span className="px-2 py-0.5 rounded bg-muted font-medium">XLS</span>
        </div>
      </div>

      <div
        className={`
          relative border-2 border-dashed rounded-xl p-8 transition-all cursor-pointer
          ${isDragging 
            ? 'border-primary bg-primary/5' 
            : 'border-border hover:border-primary/50 hover:bg-muted/30'
          }
          ${isLoading ? 'opacity-50 pointer-events-none' : ''}
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleInputChange}
          className="hidden"
        />
        
        <div className="flex flex-col items-center justify-center text-center">
          {isLoading ? (
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
          ) : (
            <Upload className="w-8 h-8 text-muted-foreground mb-3" />
          )}
          <Button variant="outline" size="sm" className="mb-3" disabled={isLoading}>
            Upload
          </Button>
          <p className="text-xs text-muted-foreground">
            Drag and drop or click to upload
          </p>
        </div>
      </div>

      {/* Formatting Info */}
      <div className="bg-muted/50 rounded-xl p-4 flex gap-6">
        <div className="flex-1">
          <h4 className="text-sm font-medium text-foreground mb-2">Formatting</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            The <span className="text-destructive font-medium">phone_number</span> column is required. You can 
            also pass certain <span className="font-medium">overrides</span>. Any other columns 
            will be passed as dynamic variables.
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-3 text-xs gap-2"
            onClick={(e) => {
              e.stopPropagation();
              downloadTemplate();
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Template
          </Button>
        </div>
        
        <div className="flex-1 bg-background rounded-lg p-3 border border-border">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="font-medium text-muted-foreground">name</div>
            <div className="font-medium text-muted-foreground">phone_number</div>
            <div className="font-medium text-muted-foreground">language</div>
            <div>Nev</div>
            <div>+3838310429</div>
            <div>en</div>
            <div>Antoni</div>
            <div>+3838310429</div>
            <div>pl</div>
            <div>Thor</div>
            <div>+3838310429</div>
            <div>de</div>
          </div>
        </div>
      </div>

      {/* Parse Results */}
      {parseResult && (
        <div className="space-y-2">
          {parseResult.success && (
            <div className="flex items-center gap-2 text-sm text-success">
              <CheckCircle className="w-4 h-4" />
              Successfully parsed {parseResult.data.length} recipients
            </div>
          )}
          
          {parseResult.errors.map((error, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-destructive">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {error}
            </div>
          ))}
          
          {parseResult.warnings.slice(0, 3).map((warning, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-warning">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {warning}
            </div>
          ))}
          
          {parseResult.warnings.length > 3 && (
            <p className="text-xs text-muted-foreground">
              ...and {parseResult.warnings.length - 3} more warnings
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default FileUpload;