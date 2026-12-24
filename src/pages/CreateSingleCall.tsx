import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Play, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import Layout from '@/components/layout/Layout';
import { toast } from 'sonner';
import { COUNTRY_REGIONS } from '@/types/batch';

const API_BASE_URL =
    (import.meta as any).env?.VITE_AGENT_API_BASE_URL ?? 'http://localhost:8000';
const DEFAULT_SIP_TRUNK_ID = (import.meta as any).env?.VITE_SIP_TRUNK_ID;

const CreateSingleCall = () => {
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [region, setRegion] = useState('US');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!name.trim()) {
            toast.error('Please enter a name');
            return;
        }
        if (!phoneNumber.trim()) {
            toast.error('Please enter a phone number');
            return;
        }

        setIsSubmitting(true);
        try {
            // Auto-prepend country code if missing
            let processedPhone = phoneNumber.trim();
            if (!processedPhone.startsWith('+')) {
                const selectedRegion = COUNTRY_REGIONS.find(r => r.code === region);
                if (selectedRegion) {
                    if (processedPhone.startsWith('0')) {
                        processedPhone = processedPhone.substring(1);
                    }
                    processedPhone = `${selectedRegion.dialCode}${processedPhone}`;
                }
            }

            // Validate phone number format
            const cleanPhone = processedPhone.replace(/[^\d+]/g, '');
            const phoneRegex = /^\+?[1-9]\d{1,14}$/;
            if (!phoneRegex.test(cleanPhone)) {
                toast.error('Please enter a valid phone number');
                setIsSubmitting(false);
                return;
            }

            const payload: any = {
                sip_trunk_id: DEFAULT_SIP_TRUNK_ID || 'ST_MhUm5g8dyJWd',
                delay_between_batches: 0.5,
                max_concurrent: 1,
                phone_numbers: [cleanPhone],
                name: name.trim(),
                timing: 'immediate',
            };

            console.log('[CreateSingleCall] Sending payload:', payload);

            const res = await fetch(`${API_BASE_URL}/call-route`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok || !data?.success) {
                throw new Error(data?.error || `Call initiation failed (${res.status})`);
            }

            toast.success(`Call started for ${name}`);
            navigate('/');
        } catch (error) {
            console.error('[CreateSingleCall] Error:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to initiate call');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Layout>
            <div className="border-b border-border bg-card">
                <div className="container mx-auto px-6 py-4">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" />
                        Back to Dashboard
                    </button>
                </div>
            </div>

            <div className="container mx-auto px-6 py-8 max-w-2xl">
                <div className="bg-card border border-border rounded-xl p-8 shadow-sm">
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold mb-2">Create Single Call</h1>
                        <p className="text-muted-foreground">
                            Enter recipient details to make a single outbound call immediately.
                        </p>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="name">Recipient Name</Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="John Doe"
                                className="h-12"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2 md:col-span-1">
                                <Label>Region</Label>
                                <Select value={region} onValueChange={setRegion}>
                                    <SelectTrigger className="h-12">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {COUNTRY_REGIONS.map((r) => (
                                            <SelectItem key={r.code} value={r.code}>
                                                {r.code} ({r.dialCode})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2 md:col-span-2">
                                <Label htmlFor="phone">Phone Number</Label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <Input
                                        id="phone"
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                        placeholder="+1234567890"
                                        className="pl-10 h-12 font-mono"
                                    />
                                </div>
                            </div>
                        </div>

                        <Button
                            size="lg"
                            className="w-full mt-6"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                                    Starting Call...
                                </span>
                            ) : (
                                <>
                                    <Play className="w-4 h-4 mr-2" />
                                    Start Call
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default CreateSingleCall;
