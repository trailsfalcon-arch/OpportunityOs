'use client';

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Trash2, RefreshCw, Loader2, Check, Radar, ExternalLink, Info,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { jobSourcesApi } from '@/lib/api';
import { toast } from 'sonner';

interface Provider { id: string; label: string; requiresKey: boolean; tokenLabel: string; help: string }
interface Source {
  id: string; provider: string; label: string; token: string | null; hasSecret: boolean;
  config: any; isActive: boolean; lastSyncedAt: string | null; lastCount: number;
}

export default function SourcesPage() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [provider, setProvider] = useState('greenhouse');
  const [label, setLabel] = useState('');
  const [token, setToken] = useState('');
  const [secret, setSecret] = useState('');
  const [country, setCountry] = useState('in');
  const [what, setWhat] = useState('');
  const [query, setQuery] = useState('');
  const [syncResult, setSyncResult] = useState<Record<string, string>>({});

  const { data: providers = [] } = useQuery<Provider[]>({ queryKey: ['job-source-providers'], queryFn: jobSourcesApi.providers });
  const { data: sources = [], isLoading } = useQuery<Source[]>({ queryKey: ['job-sources'], queryFn: jobSourcesApi.list });
  const meta = useMemo(() => providers.find((p) => p.id === provider), [providers, provider]);

  const needsToken = ['greenhouse', 'lever', 'ashby', 'adzuna'].includes(provider);
  const isAdzuna = provider === 'adzuna';
  const isRemotive = provider === 'remotive';

  const invalidateJobs = () => {
    qc.invalidateQueries({ queryKey: ['job-sources'] });
    qc.invalidateQueries({ queryKey: ['jobs'] });
    qc.invalidateQueries({ queryKey: ['job-matches'] });
  };

  const createMut = useMutation({
    mutationFn: () => {
      const config: Record<string, string> = {};
      if (isAdzuna) { config.country = country || 'in'; if (what) config.what = what; }
      if (isRemotive && query) config.query = query;
      return jobSourcesApi.create({ provider, label, token: token || undefined, secret: secret || undefined, config });
    },
    onSuccess: () => {
      toast.success('Source added');
      setAdding(false); setLabel(''); setToken(''); setSecret(''); setWhat(''); setQuery('');
      qc.invalidateQueries({ queryKey: ['job-sources'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message ?? 'Could not add source'),
  });

  const syncMut = useMutation({
    mutationFn: (id: string) => jobSourcesApi.sync(id),
    onSuccess: (res: any, id) => {
      setSyncResult((s) => ({ ...s, [id]: `+${res.upserted} jobs (of ${res.fetched} fetched)` }));
      toast.success(`${res.label}: imported ${res.upserted} jobs`);
      invalidateJobs();
    },
    onError: (e: any, id) => {
      setSyncResult((s) => ({ ...s, [id]: e.response?.data?.message ?? 'Sync failed' }));
      toast.error(e.response?.data?.message ?? 'Sync failed');
    },
  });

  const syncAllMut = useMutation({
    mutationFn: () => jobSourcesApi.syncAll(),
    onSuccess: (res: any[]) => {
      const total = res.reduce((n, r) => n + (r.upserted ?? 0), 0);
      toast.success(`Imported ${total} jobs from ${res.length} sources`);
      invalidateJobs();
    },
    onError: () => toast.error('Sync-all failed'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => jobSourcesApi.remove(id),
    onSuccess: () => { toast.success('Source removed'); qc.invalidateQueries({ queryKey: ['job-sources'] }); },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Job Sources</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Pull real openings from legitimate public APIs into your database. Synced jobs feed Jobs & AI Match.
          </p>
        </div>
        <div className="flex gap-2">
          {sources.length > 0 && (
            <Button variant="outline" size="sm" className="gap-2" disabled={syncAllMut.isPending} onClick={() => syncAllMut.mutate()}>
              {syncAllMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Sync all
            </Button>
          )}
          {!adding && <Button size="sm" className="gap-2" onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> Add source</Button>}
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          Company boards (Greenhouse / Lever / Ashby) publish their own live openings — no key needed. For a company like
          Stripe, the Greenhouse token is <code className="rounded bg-muted px-1">stripe</code>. These are the companies&#39;
          official job feeds, so this is fully above-board.
        </p>
      </div>

      {adding && (
        <Card>
          <CardHeader><CardTitle className="text-base">Add a source</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Provider</Label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {providers.map((p) => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{isAdzuna || isRemotive ? 'Label' : 'Company name'}</Label>
                <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={isRemotive ? 'Remotive' : isAdzuna ? 'Adzuna India' : 'Stripe'} />
              </div>
              {needsToken && (
                <div className="space-y-1.5">
                  <Label>{meta?.tokenLabel ?? 'Token'}</Label>
                  <Input value={token} onChange={(e) => setToken(e.target.value)} placeholder={isAdzuna ? 'app_id' : 'stripe'} />
                </div>
              )}
              {isAdzuna && (
                <>
                  <div className="space-y-1.5">
                    <Label>App Key</Label>
                    <Input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="app_key" autoComplete="off" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Country</Label>
                    <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="in" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Search term</Label>
                    <Input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="software engineer" />
                  </div>
                </>
              )}
              {isRemotive && (
                <div className="space-y-1.5">
                  <Label>Search query (optional)</Label>
                  <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="react" />
                </div>
              )}
            </div>
            {meta?.help && <p className="text-xs text-muted-foreground">{meta.help}</p>}
            <div className="flex gap-2">
              <Button size="sm" className="gap-2" disabled={!label || (needsToken && !token) || (isAdzuna && !secret) || createMut.isPending} onClick={() => createMut.mutate()}>
                {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : sources.length === 0 && !adding ? (
        <Card><CardContent className="flex flex-col items-center py-14 text-center">
          <Radar className="mb-3 h-10 w-10 text-muted-foreground/30" />
          <p className="font-medium">No job sources yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Add a company board (e.g. Greenhouse token <code className="rounded bg-muted px-1">stripe</code>) and sync to pull in live openings.</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {sources.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{s.label}</span>
                  <Badge variant="secondary" className="text-[10px] uppercase">{s.provider}</Badge>
                  {s.token && <span className="text-xs text-muted-foreground">{s.token}</span>}
                </div>
                <p className="text-xs text-muted-foreground">
                  {s.lastSyncedAt ? `Last synced ${new Date(s.lastSyncedAt).toLocaleString()} · ${s.lastCount} jobs` : 'Never synced'}
                  {syncResult[s.id] && <span className="ml-1 text-emerald-600">· {syncResult[s.id]}</span>}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="ghost" className="gap-1.5" disabled={syncMut.isPending} onClick={() => syncMut.mutate(s.id)}>
                  {syncMut.isPending && syncMut.variables === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Sync
                </Button>
                <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600" onClick={() => deleteMut.mutate(s.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Separator />
      <p className="text-xs text-muted-foreground">
        After syncing, head to <a href="/dashboard/jobs" className="text-primary hover:underline">Jobs</a> and hit <span className="font-medium">AI Match</span> to rank the new roles against your base resume, then <span className="font-medium">Tailor</span> and apply via the official link.
        {' '}Adzuna needs a free key — <a href="https://developer.adzuna.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-primary hover:underline">get one <ExternalLink className="h-3 w-3" /></a>.
      </p>
    </div>
  );
}
