import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Phone, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Layout from '@/components/layout/Layout';
import EmptyState from '@/components/batch/EmptyState';
import { BatchCall } from '@/types/batch';

const BatchDashboard = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const { data: batchCalls = [], isLoading } = useQuery({
    queryKey: ['batches'],
    queryFn: async () => {
      const API_BASE_URL = (import.meta as any).env?.VITE_AGENT_API_BASE_URL ?? 'http://localhost:8000';
      const res = await fetch(`${API_BASE_URL}/batches`);
      if (!res.ok) throw new Error('Failed to fetch batches');
      const data = await res.json();
      return (data.batches || []).map((batch: any) => ({
        ...batch,
        id: batch.batch_id,
        createdAt: new Date(batch.created_at),
        recipientCount: batch.recipient_count,
        sipTrunkId: '', // Placeholder if needed
        agentId: '', // Placeholder if needed
        status: batch.status,
        type: batch.type
      }));
    }
  });

  const filteredBatches = batchCalls.filter((batch: BatchCall) =>
    batch.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Layout>
      <div className="container mx-auto px-6 py-8 max-w-5xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-foreground">Batch Calling</h1>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => navigate('/create-single')}
              className="gap-2"
            >
              <Phone className="w-4 h-4" />
              Create Single Call
            </Button>
            <Button
              onClick={() => navigate('/create')}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Batch Call
            </Button>
          </div>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search Batch Calls..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-11 h-12 rounded-full border-border"
          />
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading calls...</div>
        ) : filteredBatches.length === 0 ? (
          <EmptyState
            title="No batch calls found"
            description="You have not created any batch calls yet."
            icon={<Phone className="w-6 h-6 text-muted-foreground" />}
          />
        ) : (
          <div className="space-y-4">
            {filteredBatches.map((batch: any) => (
              <div
                key={batch.id}
                className="p-4 bg-card border border-border rounded-xl hover:shadow-sm transition-shadow cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-foreground">{batch.name}</h3>
                      {batch.type === 'single' && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">Single</span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {batch.recipientCount} recipient{batch.recipientCount !== 1 ? 's' : ''} • Created {batch.createdAt.toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`
                    px-3 py-1 rounded-full text-xs font-medium
                    ${batch.status === 'completed' ? 'bg-green-100 text-green-700' : ''}
                    ${batch.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : ''}
                    ${batch.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : ''}
                    ${batch.status === 'failed' ? 'bg-red-100 text-red-700' : ''}
                  `}>
                    {(batch.status || 'unknown').replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default BatchDashboard;