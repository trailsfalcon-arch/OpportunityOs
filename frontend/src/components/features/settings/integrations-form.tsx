'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Check, KeyRound, Save } from 'lucide-react';
import { settingsApi } from '@/lib/api';
import { toast } from 'sonner';

export function IntegrationsForm() {
  const qc = useQueryClient();
  const [firecrawlKey, setFirecrawlKey] = useState('');

  const { data: integrations, isLoading } = useQuery({
    queryKey: ['settings', 'integrations'],
    queryFn: settingsApi.getIntegrations
  });

  useEffect(() => {
    if (integrations) {
      setFirecrawlKey(integrations.firecrawl || '');
    }
  }, [integrations]);

  const saveMut = useMutation({
    mutationFn: () => settingsApi.updateIntegrations({ firecrawl: firecrawlKey }),
    onSuccess: () => {
      toast.success('Integrations saved successfully');
      qc.invalidateQueries({ queryKey: ['settings', 'integrations'] });
    },
    onError: () => toast.error('Failed to save integrations')
  });

  if (isLoading) {
    return <div className="text-sm text-muted-foreground animate-pulse">Loading settings...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Integrations</CardTitle>
        <CardDescription>Configure third-party API keys for scraping and automation.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Firecrawl */}
        <div className="space-y-3">
          <div>
            <Label className="text-base font-semibold">Firecrawl</Label>
            <p className="text-xs text-muted-foreground mt-1">
              Used by the FDE Agents to intelligently scrape companies and discover jobs.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                <KeyRound className="h-4 w-4" />
              </div>
              <Input 
                type="password" 
                className="pl-9" 
                placeholder="fc-..." 
                value={firecrawlKey}
                onChange={(e) => setFirecrawlKey(e.target.value)}
              />
            </div>
            {integrations?.firecrawl && (
              <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                <Check className="h-3.5 w-3.5" /> Configured
              </span>
            )}
          </div>
        </div>

        {/* Action */}
        <div className="pt-4 flex justify-start">
          <Button disabled={saveMut.isPending} onClick={() => saveMut.mutate()} className="gap-2">
            {saveMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Integrations
          </Button>
        </div>

      </CardContent>
    </Card>
  );
}
