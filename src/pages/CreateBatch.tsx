import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Play, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Layout from '@/components/layout/Layout';
import FileUpload from '@/components/batch/FileUpload';
import RecipientsTable from '@/components/batch/RecipientsTable';
import { Recipient } from '@/types/batch';
import { toast } from 'sonner';
import { api } from '@/lib/utils';

// Frontend config – keep it minimal and match the working curl as closely as possible
// NOTE: Browsers treat 5061 as an "unsafe" port and will block requests to it.
// Run the Flask backend on a safe HTTP port (e.g. 8000) and point the frontend there.
const API_BASE_URL =
  (import.meta as any).env?.VITE_AGENT_API_BASE_URL ?? 'http://localhost:8000';
// Optional – if set, we send it; if not, backend uses SIP_TRUNK_ID from env
const DEFAULT_SIP_TRUNK_ID = (import.meta as any).env?.VITE_SIP_TRUNK_ID;

const CreateBatch = () => {
  const navigate = useNavigate();

  // State
  const [batchName, setBatchName] = useState('Untitled Batch');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [timing, setTiming] = useState<'immediate' | 'scheduled'>('immediate');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('');

  /**
   * Normalize a phone number into E.164-like format.
   * Examples:
   *  " 999 999 9999 " -> "++91 90000 00000"
   *  "0091-+91 90000 00000" -> "+91 90000 00000"
   */
  const normalizePhoneNumber = (raw: string): string => {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) return '';

    // Remove everything except digits and leading +
    let cleaned = trimmed.replace(/[^\d+]/g, '');
    if (cleaned.startsWith('00')) cleaned = `+${cleaned.slice(2)}`;
    if (!cleaned.startsWith('+')) cleaned = `+${cleaned}`;

    const digits = cleaned.slice(1);
    if (!/^\d{8,15}$/.test(digits)) {
      return '';
    }
    return `+${digits}`;
  };

  const handleUpload = (newRecipients: Recipient[]) => {
    setRecipients(newRecipients);
  };

  const handleUpdateRecipient = (id: string, updates: Partial<Recipient>) => {
    setRecipients(prev =>
      prev.map(r => (r.id === id ? { ...r, ...updates } : r)),
    );
  };

  const handleRemoveRecipient = (id: string) => {
    setRecipients(prev => prev.filter(r => r.id !== id));
  };

  const handleSaveUpdates = async (updatedRecipients: Recipient[]) => {
    const result = await api.updateRecipients(updatedRecipients);

    if (!result.success) {
      throw new Error(result.error || 'Failed to update recipients');
    }

    // Update local state with validated data from server
    if (result.recipients) {
      setRecipients(result.recipients);
    }

    console.log('[CreateBatch] Recipients updated successfully');
  };

  const handleTestCall = () => {
    toast.info('Test call feature coming soon');
  };

  const handleSubmit = async () => {
    if (!batchName.trim()) {
      toast.error('Please enter a batch name');
      return;
    }
    if (recipients.length === 0) {
      toast.error('Please upload recipients');
      return;
    }

    if (timing === 'scheduled' && !scheduledTime) {
      toast.error('Please select a time for the scheduled call');
      return;
    }

    setIsSubmitting(true);
    try {
      // Normalize and validate numbers
      const validRecipients = recipients
        .map(r => ({
          phone: normalizePhoneNumber(r.phone_number),
          name: r.name
        }))
        .filter(r => r.phone);

      if (validRecipients.length === 0) {
        toast.error('No valid recipient phone numbers found');
        return;
      }

      // Build payload
      const payload: any = {
        sip_trunk_id: DEFAULT_SIP_TRUNK_ID || 'ST_MhUm5g8dyJWd',
        delay_between_batches: 0.5,
        max_concurrent: 100,
        recipients: validRecipients,
        phone_numbers: validRecipients.map(r => r.phone), // Backward compatibility
        name: batchName,
        // Send scheduled_at if timing is scheduled
        scheduled_at: timing === 'scheduled' ? new Date(scheduledTime).toISOString() : undefined,
      };

      console.log('[CreateBatch] Sending payload:', payload);

      const res = await fetch(`${API_BASE_URL}/call-route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `Call initiation failed (${res.status})`);
      }

      if (timing === 'scheduled') {
        toast.success(`Batch scheduled for ${new Date(scheduledTime).toLocaleString()}`);
      } else {
        // Immediate success logic
        if (data.summary) {
          // ...
          toast.success(`Started batch "${batchName}"`);
        } else {
          toast.success(`Started batch "${batchName}"`);
        }
      }

      navigate('/');
    } catch (error) {
      // ... (error handling)
      console.error(error);
      toast.error('Failed to submit');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      {/* ... (header) ... */}

      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Form */}
          <div className="space-y-6">
            {/* Batch Name */}
            <div className="space-y-2">
              <Label htmlFor="batch-name">Batch name</Label>
              <Input
                id="batch-name"
                value={batchName}
                onChange={e => setBatchName(e.target.value)}
                placeholder="Enter batch name"
                className="h-12"
              />
            </div>

            {/* File Upload */}
            <FileUpload onUpload={handleUpload} />

            {/* Timing */}
            <div className="space-y-3">
              <Label>Timing</Label>
              <div className="flex gap-2">
                <Button
                  variant={timing === 'immediate' ? 'default' : 'outline'}
                  className="flex-1 h-12"
                  onClick={() => setTiming('immediate')}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Send immediately
                </Button>
                <Button
                  variant={timing === 'scheduled' ? 'default' : 'outline'}
                  className="flex-1 h-12"
                  onClick={() => setTiming('scheduled')}
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Schedule for later
                </Button>
              </div>

              {/* Date Picker (visible only when scheduled) */}
              {timing === 'scheduled' && (
                <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                  <Label>Select Start Time</Label>
                  <Input
                    type="datetime-local"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="h-12 mt-1"
                    min={new Date().toISOString().slice(0, 16)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Call will start automatically at this time.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Recipients Preview */}
          {/* ... (RecipientsTable) ... */}
          <div className="bg-secondary/30 rounded-2xl p-6">
            <RecipientsTable
              recipients={recipients}
              onUpdateRecipient={handleUpdateRecipient}
              onRemoveRecipient={handleRemoveRecipient}
              onSaveUpdates={handleSaveUpdates}
              onAddRecipient={(recipient) => {
                setRecipients(prev => [...prev, recipient]);
                toast.success('Recipient added');
              }}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-center gap-4 mt-12 pb-8">
          {/* ... buttons ... */}
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={isSubmitting || recipients.length === 0}
            className="min-w-[180px]"
          >
            {isSubmitting ? 'Submitting...' : timing === 'scheduled' ? 'Schedule Batch' : 'Start Batch Call'}
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default CreateBatch;
