import { useState } from 'react';
import { Recipient, COUNTRY_REGIONS } from '@/types/batch';
import { Table as TableIcon, Trash2, Edit2, Check, X, Save } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import EmptyState from './EmptyState';

interface RecipientsTableProps {
  recipients: Recipient[];
  onUpdateRecipient: (id: string, updates: Partial<Recipient>) => void;
  onRemoveRecipient: (id: string) => void;
  onSaveUpdates?: (recipients: Recipient[]) => Promise<void>;
  onAddRecipient?: (recipient: Recipient) => void;
}

const RecipientsTable = ({
  recipients,
  onUpdateRecipient,
  onRemoveRecipient,
  onSaveUpdates,
  onAddRecipient
}: RecipientsTableProps) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingData, setEditingData] = useState<Partial<Recipient>>({});
  const [isSaving, setIsSaving] = useState(false);

  // New Recipient State
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newRecipientData, setNewRecipientData] = useState<Partial<Recipient>>({
    region: 'US'
  });

  const handleAddSubmit = () => {
    if (!onAddRecipient) return;

    // Validation
    if (!newRecipientData.name?.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!newRecipientData.phone_number?.trim()) {
      toast.error('Phone number is required');
      return;
    }

    let processedPhone = newRecipientData.phone_number.trim();

    // Auto-prepend country code if missing
    if (!processedPhone.startsWith('+')) {
      const selectedRegion = COUNTRY_REGIONS.find(r => r.code === (newRecipientData.region || 'US'));
      if (selectedRegion) {
        if (processedPhone.startsWith('0')) {
          processedPhone = processedPhone.substring(1);
        }
        processedPhone = `${selectedRegion.dialCode}${processedPhone}`;
      }
    }

    // Validate phone number format
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    const cleanPhone = processedPhone.replace(/[^\d+]/g, '');
    if (!phoneRegex.test(cleanPhone)) {
      toast.error('Please enter a valid phone number');
      return;
    }

    const newRecipient: Recipient = {
      id: crypto.randomUUID(),
      name: newRecipientData.name.trim(),
      region: newRecipientData.region || 'US',
      ...newRecipientData,
      phone_number: cleanPhone
    } as Recipient;

    onAddRecipient(newRecipient);
    setNewRecipientData({ region: 'US' });
    setIsAddDialogOpen(false);
  };

  const handleEdit = (recipient: Recipient) => {
    setEditingId(recipient.id);
    setEditingData({ ...recipient });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingData({});
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editingData) return;

    // Basic validation
    if (!editingData.name?.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!editingData.phone_number?.trim()) {
      toast.error('Phone number is required');
      return;
    }

    // Validate phone number format
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    const cleanPhone = editingData.phone_number.replace(/[^\d+]/g, '');
    if (!phoneRegex.test(cleanPhone)) {
      toast.error('Please enter a valid phone number');
      return;
    }

    try {
      // Update locally first
      onUpdateRecipient(editingId, editingData);

      // If API save function is provided, try to call it
      if (onSaveUpdates) {
        setIsSaving(true);
        try {
          const updatedRecipients = recipients.map(r =>
            r.id === editingId ? { ...r, ...editingData } : r
          );
          await onSaveUpdates(updatedRecipients);
          toast.success('Recipient updated successfully');
        } catch (error) {
          // API failed, but local update succeeded
          toast.success('Recipient updated locally (API unavailable)');
          console.warn('API call failed, continuing with local update:', error);
        }
      } else {
        toast.success('Recipient updated');
      }

      setEditingId(null);
      setEditingData({});
    } catch (error) {
      toast.error('Failed to update recipient');
      console.error('Error updating recipient:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancelEdit();
    }
  };

  const handleSaveAll = async () => {
    if (!onSaveUpdates) return;

    try {
      setIsSaving(true);
      try {
        await onSaveUpdates(recipients);
        toast.success('All recipients saved successfully');
      } catch (error) {
        // API failed, but data is still valid locally
        toast.success('Recipients ready for batch call (API unavailable)');
        console.warn('API call failed, continuing with local data:', error);
      }
    } catch (error) {
      toast.error('Failed to save recipients');
      console.error('Error saving recipients:', error);
    } finally {
      setIsSaving(false);
    }
  };
  if (recipients.length === 0) {
    return (
      <EmptyState
        title="No recipients yet"
        description="Upload a CSV to start adding recipients to this batch call"
        icon={<TableIcon className="w-6 h-6 text-muted-foreground" />}
      />
    );
  }

  return (
    <div className="border border-border rounded-xl overflow-hidden bg-card">
      {onSaveUpdates && (
        <div className="px-4 py-3 bg-muted/20 border-b border-border flex justify-between items-center flex-wrap gap-2">
          <div>
            <p className="text-sm text-muted-foreground">
              Click <Edit2 className="w-3 h-3 inline mx-1" /> to edit recipient details
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Press Enter to save, Escape to cancel
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onAddRecipient && (
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Recipient
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Recipient</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        placeholder="John Doe"
                        value={newRecipientData.name || ''}
                        onChange={(e) => setNewRecipientData(prev => ({ ...prev, name: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        placeholder="+1234567890"
                        value={newRecipientData.phone_number || ''}
                        onChange={(e) => setNewRecipientData(prev => ({ ...prev, phone_number: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="region">Region</Label>
                      <Select
                        value={newRecipientData.region || 'US'}
                        onValueChange={(value) => setNewRecipientData(prev => ({ ...prev, region: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRY_REGIONS.map((region) => (
                            <SelectItem key={region.code} value={region.code}>
                              {region.code} ({region.dialCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleAddSubmit}>Add Recipient</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            <Button
              onClick={handleSaveAll}
              disabled={isSaving}
              size="sm"
              className="gap-2"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save All Changes'}
            </Button>
          </div>
        </div>
      )}
      <div className="overflow-auto max-h-[500px]">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Name</TableHead>
              <TableHead className="font-semibold">Phone Number</TableHead>
              <TableHead className="font-semibold">Region</TableHead>
              <TableHead className="w-24">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recipients.map((recipient) => {
              const isEditing = editingId === recipient.id;

              return (
                <TableRow key={recipient.id} className="animate-fade-in">
                  <TableCell className="font-medium">
                    {isEditing ? (
                      <Input
                        value={editingData.name || ''}
                        onChange={(e) => setEditingData(prev => ({ ...prev, name: e.target.value }))}
                        onKeyDown={handleKeyDown}
                        className="h-8 text-sm"
                        placeholder="Name"
                        autoFocus
                      />
                    ) : (
                      recipient.name
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {isEditing ? (
                      <Input
                        value={editingData.phone_number || ''}
                        onChange={(e) => setEditingData(prev => ({ ...prev, phone_number: e.target.value }))}
                        onKeyDown={handleKeyDown}
                        className="h-8 text-sm font-mono"
                        placeholder="+1234567890"
                      />
                    ) : (
                      recipient.phone_number
                    )}
                  </TableCell>
                  <TableCell>
                    {isEditing ? (
                      <Select
                        value={editingData.region || recipient.region}
                        onValueChange={(value) => setEditingData(prev => ({ ...prev, region: value }))}
                      >
                        <SelectTrigger className="w-[130px] h-8 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRY_REGIONS.map((region) => (
                            <SelectItem key={region.code} value={region.code}>
                              {region.code} ({region.dialCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Select
                        value={recipient.region}
                        onValueChange={(value) =>
                          onUpdateRecipient(recipient.id, { region: value })
                        }
                      >
                        <SelectTrigger className="w-[130px] h-8 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRY_REGIONS.map((region) => (
                            <SelectItem key={region.code} value={region.code}>
                              {region.code} ({region.dialCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {isEditing ? (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-green-600 hover:text-green-700"
                            onClick={handleSaveEdit}
                            disabled={isSaving}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={handleCancelEdit}
                            disabled={isSaving}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => handleEdit(recipient)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => onRemoveRecipient(recipient.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <div className="px-4 py-3 bg-muted/30 border-t border-border">
        <p className="text-sm text-muted-foreground">
          Total: <span className="font-semibold text-foreground">{recipients.length}</span> recipients
        </p>
      </div>
    </div>
  );
};

export default RecipientsTable;