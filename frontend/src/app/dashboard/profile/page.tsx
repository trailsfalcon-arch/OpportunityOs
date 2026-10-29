'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Plus, Star, Trash2, Zap, KeyRound, Check, X, Loader2, ExternalLink,
  Cpu, FileText, Save, Brain, Briefcase, Award, Sparkles, Search,
  ArrowUpRight, CheckCircle2, TrendingUp, DollarSign, Target, Shield,
  Layers, MapPin, Building,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { aiProvidersApi, resumeApi, profileApi } from '@/lib/api';
import { toast } from 'sonner';

interface Preset {
  id: string;
  label: string;
  baseUrl: string | null;
  defaultModel: string;
  models: string[];
  requiresKey: boolean;
  docsUrl: string;
  note?: string;
}

interface ProviderConfig {
  id: string;
  label: string;
  provider: string;
  baseUrl: string | null;
  model: string;
  isDefault: boolean;
  isActive: boolean;
  hasKey: boolean;
  keyHint: string | null;
}

const TIER_LABELS: Record<string, string> = {
  TOP_10: '⭐ Top 10 Target Priorities',
  TIER_1: 'Tier 1: Best Fit + High Income',
  TIER_2: 'Tier 2: Tech & Automation Heavy',
  TIER_3: 'Tier 3: Strategic & Consulting',
  TIER_4: 'Tier 4: Product & Growth',
  TIER_5: 'Tier 5: Travel Tech Specialists',
  TIER_6: 'Tier 6: AI Operations & Workflows',
  TIER_7: 'Tier 7: Sales & Partnerships',
  TIER_8: 'Tier 8: Emerging Tech & Niches',
  TIER_9: 'Tier 9: Executive & Advisory',
  ALL: 'All 50+ Seeded Roles',
};

export default function ProfilePage() {
  const router = useRouter();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState<'matrix' | 'preferences' | 'providers'>('matrix');

  // AI Provider state
  const [adding, setAdding] = useState(false);
  const [presetId, setPresetId] = useState('nvidia');
  const [label, setLabel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [testResult, setTestResult] = useState<Record<string, { ok: boolean; text: string }>>({});

  // Target roles filtering state
  const [selectedTier, setSelectedTier] = useState('TOP_10');
  const [roleSearch, setRoleSearch] = useState('');

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile-full'],
    queryFn: profileApi.getFull,
  });

  const updateProfileMut = useMutation({
    mutationFn: (updates: any) => profileApi.update(updates),
    onSuccess: () => {
      toast.success('Preferences updated');
      qc.invalidateQueries({ queryKey: ['profile-full'] });
    },
    onError: () => toast.error('Failed to update preferences'),
  });

  const toggleWorkMode = (mode: string) => {
    const current = profile?.preferredWorkModes || [];
    const next = current.includes(mode) ? current.filter((m: string) => m !== mode) : [...current, mode];
    updateProfileMut.mutate({ preferredWorkModes: next });
  };

  const toggleEmploymentType = (type: string) => {
    const current = profile?.preferredEmploymentTypes || [];
    const next = current.includes(type) ? current.filter((t: string) => t !== type) : [...current, type];
    updateProfileMut.mutate({ preferredEmploymentTypes: next });
  };

  // AI Providers Data
  const { data: presets = [] } = useQuery<Preset[]>({
    queryKey: ['ai-presets'],
    queryFn: aiProvidersApi.presets,
  });

  const { data: providers = [], isLoading: providersLoading } = useQuery<ProviderConfig[]>({
    queryKey: ['ai-providers'],
    queryFn: aiProvidersApi.list,
  });

  const preset = useMemo(() => presets.find((p) => p.id === presetId), [presets, presetId]);

  useEffect(() => {
    if (preset) {
      setLabel(preset.label);
      setBaseUrl(preset.baseUrl ?? '');
      setModel(preset.defaultModel);
      setApiKey('');
    }
  }, [preset]);

  const addMut = useMutation({
    mutationFn: () =>
      aiProvidersApi.create({
        label,
        provider: presetId,
        baseUrl: baseUrl || undefined,
        model,
        apiKey: apiKey || undefined,
      }),
    onSuccess: () => {
      toast.success('AI Provider configured successfully');
      setAdding(false);
      qc.invalidateQueries({ queryKey: ['ai-providers'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message ?? 'Failed to add provider'),
  });

  const testMut = useMutation({
    mutationFn: (id: string) => aiProvidersApi.test(id),
    onSuccess: (res: any, id: string) => {
      setTestResult((prev) => ({ ...prev, [id]: { ok: res.ok, text: res.response ?? res.error ?? 'OK' } }));
    },
    onError: (err: any, id: string) => {
      setTestResult((prev) => ({ ...prev, [id]: { ok: false, text: err.response?.data?.message ?? 'Connection failed' } }));
    },
  });

  const targetRoles: any[] = (profile as any)?.targetRoles || [];

  // Filtered Roles
  const filteredRoles = useMemo(() => {
    let list = targetRoles;
    if (selectedTier === 'TOP_10') {
      list = list.filter((r) => r.topRank);
      list.sort((a, b) => (a.topRank ?? 99) - (b.topRank ?? 99));
    } else if (selectedTier !== 'ALL') {
      const tierNum = parseInt(selectedTier.replace('TIER_', ''), 10);
      list = list.filter((r) => r.tier === tierNum);
    }

    if (roleSearch.trim()) {
      const q = roleSearch.toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.category || '').toLowerCase().includes(q) ||
          (r.positioningRationale || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [targetRoles, selectedTier, roleSearch]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Target Roles & Candidate Profile
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              5-Factor Weighted Framework
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Calibrated for 15+ years experience across AI automation, product building, and B2B sales.
          </p>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
        <TabsList className="grid grid-cols-3 w-full max-w-lg h-10 p-1 bg-muted/60 border border-border/70 rounded-xl">
          <TabsTrigger value="matrix" className="text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-xs">
            1. Target Career Roles (50+)
          </TabsTrigger>
          <TabsTrigger value="preferences" className="text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-xs">
            2. Work Preferences
          </TabsTrigger>
          <TabsTrigger value="providers" className="text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-xs">
            3. AI Engine & Keys
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TARGET ROLES MATRIX */}
        <TabsContent value="matrix" className="space-y-5">
          {/* Filter & Search Bar */}
          <Card className="border-border/70 shadow-card bg-card">
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search roles by keyword, skill, or tier rationale..."
                    value={roleSearch}
                    onChange={(e) => setRoleSearch(e.target.value)}
                    className="pl-9 text-xs h-9.5 rounded-xl border-border/80 bg-muted/30"
                  />
                  {roleSearch && (
                    <button
                      onClick={() => setRoleSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <Select value={selectedTier} onValueChange={setSelectedTier}>
                  <SelectTrigger className="h-9.5 text-xs w-full sm:w-[260px] rounded-xl border-border/80 bg-muted/30 font-semibold">
                    <SelectValue placeholder="Select Tier / Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TIER_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k} className="text-xs">
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Tier Pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50 text-xs">
                {['TOP_10', 'TIER_1', 'TIER_2', 'TIER_3', 'TIER_4', 'TIER_5', 'ALL'].map((tierKey) => (
                  <Badge
                    key={tierKey}
                    variant={selectedTier === tierKey ? 'default' : 'outline'}
                    className={`cursor-pointer transition-all text-[11px] py-0.5 px-2.5 rounded-lg ${
                      selectedTier === tierKey
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'hover:bg-muted/70 text-muted-foreground border-border/80'
                    }`}
                    onClick={() => setSelectedTier(tierKey)}
                  >
                    {tierKey === 'TOP_10' ? '⭐ Top 10' : tierKey === 'ALL' ? 'All Roles' : tierKey.replace('_', ' ')}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Roles Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRoles.map((role: any, idx: number) => {
              const breakdown = role.breakdown || {};

              return (
                <motion.div
                  key={role.id || idx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.25) }}
                >
                  <Card className="h-full flex flex-col justify-between border-border/70 shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-200 group">
                    <CardContent className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          {role.topRank ? (
                            <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-semibold">
                              ⭐ Priority #{role.topRank}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/80">
                              Tier {role.tier}
                            </Badge>
                          )}
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {role.fitScore}% Fit
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                          {role.title}
                        </h3>

                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {role.positioningRationale || role.category}
                        </p>

                        {/* Salary Badges */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                          <Badge variant="secondary" className="bg-muted/60 text-foreground/80 font-mono text-[10px]">
                            🇮🇳 {role.salaryIndia}
                          </Badge>
                          <Badge variant="secondary" className="bg-muted/60 text-foreground/80 font-mono text-[10px]">
                            🌐 {role.salaryGlobal}
                          </Badge>
                        </div>
                      </div>

                      {/* 5-Factor Mini Breakdown Bar */}
                      <div className="pt-3 border-t border-border/50 space-y-2">
                        <div className="grid grid-cols-5 gap-1 text-[9px] text-center text-muted-foreground bg-muted/30 p-1.5 rounded-lg border border-border/50">
                          <div>
                            <span className="font-bold text-foreground block">{breakdown.experienceFit ?? 90}%</span>
                            <span>Exp</span>
                          </div>
                          <div>
                            <span className="font-bold text-foreground block">{breakdown.easeOfLanding ?? 80}%</span>
                            <span>Ease</span>
                          </div>
                          <div>
                            <span className="font-bold text-foreground block">{breakdown.incomePotential ?? 85}%</span>
                            <span>Inc</span>
                          </div>
                          <div>
                            <span className="font-bold text-foreground block">{breakdown.futureGrowth ?? 95}%</span>
                            <span>Grw</span>
                          </div>
                          <div>
                            <span className="font-bold text-foreground block">{breakdown.uniquenessAdvantage ?? 80}%</span>
                            <span>Uniq</span>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          className="w-full h-8 text-xs font-semibold rounded-lg gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
                          onClick={() => router.push(`/dashboard/jobs?q=${encodeURIComponent(role.title)}`)}
                        >
                          <Search className="h-3 w-3" />
                          <span>Search Verified Jobs</span>
                          <ArrowUpRight className="h-3 w-3 ml-auto" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 2: WORK PREFERENCES */}
        <TabsContent value="preferences" className="space-y-6">
          <Card className="border-border/70 shadow-card">
            <CardHeader className="p-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" /> Career & Employment Preferences
              </CardTitle>
              <CardDescription className="text-xs">
                Configure your target locations, work modes, and contract terms.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-6">
              {/* Work Modes */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground">Preferred Work Modes</label>
                <div className="flex flex-wrap gap-2">
                  {['REMOTE', 'HYBRID', 'ON_SITE'].map((mode) => {
                    const active = (profile?.preferredWorkModes || []).includes(mode);
                    return (
                      <Badge
                        key={mode}
                        variant={active ? 'default' : 'outline'}
                        className={`cursor-pointer text-xs py-1 px-3 rounded-xl transition-all ${
                          active ? 'bg-primary text-primary-foreground font-semibold' : 'hover:bg-muted text-muted-foreground'
                        }`}
                        onClick={() => toggleWorkMode(mode)}
                      >
                        {mode === 'REMOTE' ? '🌐 100% Remote' : mode === 'HYBRID' ? '🏢 Hybrid' : '📍 On-Site'}
                      </Badge>
                    );
                  })}
                </div>
              </div>

              {/* Employment Types */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground">Employment Types</label>
                <div className="flex flex-wrap gap-2">
                  {['FULL_TIME', 'CONTRACT', 'FREELANCE', 'PART_TIME'].map((type) => {
                    const active = (profile?.preferredEmploymentTypes || []).includes(type);
                    return (
                      <Badge
                        key={type}
                        variant={active ? 'default' : 'outline'}
                        className={`cursor-pointer text-xs py-1 px-3 rounded-xl transition-all ${
                          active ? 'bg-primary text-primary-foreground font-semibold' : 'hover:bg-muted text-muted-foreground'
                        }`}
                        onClick={() => toggleEmploymentType(type)}
                      >
                        {type.replace('_', ' ')}
                      </Badge>
                    );
                  })}
                </div>
              </div>

              {/* Target Location */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Location / Base City</label>
                  <Input
                    defaultValue={profile?.location || 'Bengaluru, India / Remote'}
                    onBlur={(e) => updateProfileMut.mutate({ location: e.target.value })}
                    className="text-xs rounded-xl h-9 border-border/80"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Years of Experience</label>
                  <Input
                    type="number"
                    defaultValue={profile?.yearsExperience || 15}
                    onBlur={(e) => updateProfileMut.mutate({ yearsExperience: parseInt(e.target.value, 10) })}
                    className="text-xs rounded-xl h-9 border-border/80"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: AI ENGINE & PROVIDERS */}
        <TabsContent value="providers" className="space-y-6">
          <Card className="border-border/70 shadow-card">
            <CardHeader className="p-5 border-b border-border/50 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-primary" /> Configured AI Models & Providers
                </CardTitle>
                <CardDescription className="text-xs">
                  Active LLMs used for resume tailoring, ATS scoring, and agent sessions.
                </CardDescription>
              </div>
              <Button
                size="sm"
                className="text-xs font-semibold rounded-xl h-8.5 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={() => setAdding(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Add Provider
              </Button>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {providers.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {providers.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl border border-border/70 bg-card flex flex-col justify-between gap-3 shadow-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-foreground">{p.label}</span>
                          {p.isDefault && (
                            <Badge className="bg-primary/10 text-primary text-[10px] border-primary/20">
                              Default
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-muted-foreground">{p.model}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/50">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px] rounded-lg border-border/80"
                          disabled={testMut.isPending}
                          onClick={() => testMut.mutate(p.id)}
                        >
                          {testMut.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Test Connection'}
                        </Button>
                        {testResult[p.id] && (
                          <span
                            className={`text-[10px] font-semibold ${
                              testResult[p.id].ok ? 'text-emerald-600' : 'text-destructive'
                            }`}
                          >
                            {testResult[p.id].ok ? 'Connected ✓' : 'Failed ✕'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No custom AI providers added yet. Default system provider is active.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
