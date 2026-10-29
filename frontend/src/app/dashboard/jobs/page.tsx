'use client';

import { useState, useRef, useEffect, Suspense, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, MapPin, Briefcase, Clock, ExternalLink, BookmarkPlus,
  Filter, Zap, Wand2, Target, Sparkles, Loader2, RefreshCw, Globe,
  Building2, Star, Check, LayoutGrid, List, SlidersHorizontal,
  ChevronRight, ArrowUpRight, X, ShieldCheck, DollarSign,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { jobsApi, resumeApi, jobSourcesApi } from '@/lib/api';
import { toast } from 'sonner';

function JobsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qc = useQueryClient();

  const urlQuery = searchParams.get('q') || '';

  const [search, setSearch] = useState(urlQuery);
  const [workMode, setWorkMode] = useState<string>('ALL');
  const [companyCategory, setCompanyCategory] = useState<string>('ALL');
  const [country, setCountry] = useState<string>('ALL');
  const [debouncedSearch, setDebouncedSearch] = useState(urlQuery);
  const [matchMode, setMatchMode] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Quick filter presets
  const [quickFilter, setQuickFilter] = useState<'all' | 'remote' | 'high_match' | 'india' | 'tech'>('all');

  // Fetch dialog state
  const [fetchDialogOpen, setFetchDialogOpen] = useState(false);
  const [fetchKeyword, setFetchKeyword] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [isScrapingFull, setIsScrapingFull] = useState(false);

  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (urlQuery && urlQuery !== search) {
      setSearch(urlQuery);
      setDebouncedSearch(urlQuery);
    }
  }, [urlQuery]);

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', { q: debouncedSearch, workMode, companyCategory, country }],
    queryFn: () =>
      jobsApi.list({
        q: debouncedSearch || undefined,
        workMode: workMode === 'ALL' ? undefined : workMode || undefined,
        companyCategory: companyCategory === 'ALL' ? undefined : companyCategory || undefined,
        country: country === 'ALL' ? undefined : country || undefined,
      }),
  });

  const { data: matches, isLoading: matchLoading } = useQuery<any[]>({
    queryKey: ['job-matches'],
    queryFn: resumeApi.jobMatches,
    enabled: matchMode,
    retry: false,
  });

  const rawJobs: any[] = data?.data ?? [];

  // Client-side quick filter enhancement
  const displayJobs = useMemo(() => {
    let list = rawJobs;
    if (quickFilter === 'remote') {
      list = list.filter((j) => j.workMode === 'REMOTE' || /remote/i.test(j.location || ''));
    } else if (quickFilter === 'india') {
      list = list.filter((j) => /india|bengaluru|bangalore|delhi|mumbai/i.test(j.location || '') || j.country === 'India');
    } else if (quickFilter === 'tech') {
      list = list.filter((j) => ['stripe', 'figma', 'gitlab', 'notion', 'zapier', 'remotive'].some((k) => (j.company || '').toLowerCase().includes(k)));
    }
    return list;
  }, [rawJobs, quickFilter]);

  const handleSearchChange = (v: string) => {
    setSearch(v);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => setDebouncedSearch(v), 300);
  };

  const handleBookmark = async (job: any) => {
    try {
      await jobsApi.createApplication({
        jobId: job.id || job.jobId,
        title: job.title,
        company: job.company,
        status: 'BOOKMARKED',
      });
      toast.success('Job saved to your pipeline!');
    } catch {
      toast.error('Failed to bookmark job');
    }
  };

  const handleTailor = (job: any) => {
    const jd = [
      job.description?.trim() || job.jobDescription?.trim() || `${job.title} at ${job.company}.`,
      job.skills?.length ? `Required skills: ${job.skills.join(', ')}.` : '',
    ]
      .filter(Boolean)
      .join('\n');
    sessionStorage.setItem(
      'oos:tailorJob',
      JSON.stringify({ jobDescription: jd, jobTitle: job.title ?? '', company: job.company ?? '' })
    );
    router.push('/dashboard/resume');
  };

  const handleRunDiscovery = async (query?: string) => {
    setIsFetching(true);
    const toastId = toast.loading(
      query ? `Searching verified ATS boards for "${query}"...` : 'AI is discovering tailored jobs across ATS boards...'
    );
    try {
      const res = await resumeApi.discoverJobs(query);
      toast.success(res?.message || `Discovered ${res?.jobsDiscovered ?? 0} jobs!`, { id: toastId });
      setFetchDialogOpen(false);
      setFetchKeyword('');
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['job-matches'] });
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Failed to discover jobs. Ensure Firecrawl key is set.', { id: toastId });
    } finally {
      setIsFetching(false);
    }
  };

  const syncBoardsMut = useMutation({
    mutationFn: () => jobSourcesApi.syncAll(),
    onSuccess: (res: any[]) => {
      const total = res?.reduce?.((n: number, r: any) => n + (r?.upserted ?? 0), 0) ?? 0;
      toast.success(`Imported ${total} verified jobs from company boards!`);
      setFetchDialogOpen(false);
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['job-matches'] });
    },
    onError: (e: any) => {
      toast.error(e.response?.data?.message || 'Sync-all job boards failed');
    },
  });

  const handleScrapeFull = async (jobId: string) => {
    if (!jobId) return;
    setIsScrapingFull(true);
    const toastId = toast.loading('Extracting full description from employer webpage...');
    try {
      const updated = await jobsApi.scrapeFull(jobId);
      toast.success('Extracted full job description!', { id: toastId });
      setSelectedJob((prev: any) => ({ ...prev, description: updated.description }));
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['job-matches'] });
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Could not scrape page.', { id: toastId });
    } finally {
      setIsScrapingFull(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header & Metrics Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Job Discovery & Fit Ranking
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              Verified ATS
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Browse live verified roles from Greenhouse, Lever, and Remotive or calculate 5-factor AI fit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant={matchMode ? 'default' : 'outline'}
            className={`gap-2 text-xs font-semibold rounded-xl h-9 transition-all ${
              matchMode
                ? 'bg-gradient-to-r from-primary to-indigo-600 text-primary-foreground shadow-sm'
                : 'border-primary/40 text-primary hover:bg-primary/5'
            }`}
            onClick={() => setMatchMode(!matchMode)}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{matchMode ? 'Showing 5-Factor Fit Ranking' : 'AI Match (5 Factors)'}</span>
          </Button>

          <Button
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl h-9 text-xs font-semibold shadow-xs"
            onClick={() => setFetchDialogOpen(true)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Discover / Sync Jobs</span>
          </Button>
        </div>
      </div>

      {/* Unified Search & Control Bar */}
      <Card className="border-border/70 shadow-card bg-card">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col lg:flex-row items-center gap-3">
            {/* Search input */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by title, skill (AI, B2B Sales, Product, Tourism), or company..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9 pr-9 h-10 text-xs bg-muted/40 hover:bg-muted/70 focus:bg-background border-border/80 rounded-xl"
              />
              {search && (
                <button
                  onClick={() => handleSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
              <Select value={workMode} onValueChange={setWorkMode}>
                <SelectTrigger className="h-10 text-xs w-[130px] rounded-xl border-border/80 bg-muted/40">
                  <SelectValue placeholder="Work Mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Modes</SelectItem>
                  <SelectItem value="REMOTE">Remote</SelectItem>
                  <SelectItem value="HYBRID">Hybrid</SelectItem>
                  <SelectItem value="ON_SITE">On-Site</SelectItem>
                </SelectContent>
              </Select>

              <Select value={companyCategory} onValueChange={setCompanyCategory}>
                <SelectTrigger className="h-10 text-xs w-[140px] rounded-xl border-border/80 bg-muted/40">
                  <SelectValue placeholder="Company Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Companies</SelectItem>
                  <SelectItem value="FORTUNE_500">Fortune 500</SelectItem>
                  <SelectItem value="TOP_COMPANY">Top Tech / MNC</SelectItem>
                  <SelectItem value="STARTUP">High Growth Startup</SelectItem>
                </SelectContent>
              </Select>

              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger className="h-10 text-xs w-[130px] rounded-xl border-border/80 bg-muted/40">
                  <SelectValue placeholder="Country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Locations</SelectItem>
                  <SelectItem value="Global">Global / Worldwide</SelectItem>
                  <SelectItem value="India">India</SelectItem>
                  <SelectItem value="USA">United States</SelectItem>
                  <SelectItem value="UK">United Kingdom</SelectItem>
                  <SelectItem value="Germany">Germany</SelectItem>
                </SelectContent>
              </Select>

              {/* View Switcher */}
              <div className="flex items-center rounded-xl border border-border/80 p-0.5 bg-muted/40 ml-auto">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="h-8.5 w-8.5 rounded-lg"
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon"
                  className="h-8.5 w-8.5 rounded-lg"
                  onClick={() => setViewMode('list')}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Filter Pill Badges */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50 text-xs">
            <span className="text-muted-foreground font-medium text-[11px]">Quick Filters:</span>
            {[
              { id: 'all', label: 'All Jobs' },
              { id: 'remote', label: '🌐 100% Remote' },
              { id: 'tech', label: '⚡ Stripe, Figma & GitLab' },
              { id: 'india', label: '🇮🇳 India / Bengaluru' },
            ].map((pill) => (
              <Badge
                key={pill.id}
                variant={quickFilter === pill.id ? 'default' : 'outline'}
                className={`cursor-pointer transition-all text-[11px] py-0.5 px-2.5 rounded-lg ${
                  quickFilter === pill.id
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'hover:bg-muted/70 text-muted-foreground border-border/80'
                }`}
                onClick={() => setQuickFilter(pill.id as any)}
              >
                {pill.label}
              </Badge>
            ))}

            {(search || workMode !== 'ALL' || companyCategory !== 'ALL' || country !== 'ALL' || quickFilter !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-[11px] text-muted-foreground hover:text-destructive px-2 ml-auto"
                onClick={() => {
                  setSearch('');
                  setDebouncedSearch('');
                  setWorkMode('ALL');
                  setCompanyCategory('ALL');
                  setCountry('ALL');
                  setQuickFilter('all');
                }}
              >
                Reset Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Content Area */}
      {matchMode ? (
        /* AI 5-FACTOR MATCH VIEW */
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-primary/10 via-card to-emerald-500/10 border border-primary/20">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">5-Factor Candidate Fit Framework Active</h3>
                <p className="text-xs text-muted-foreground">
                  Experience (30%) · Landing Ease (20%) · Income (20%) · Future Growth (20%) · Uniqueness Advantage (10%)
                </p>
              </div>
            </div>
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5">
              Calibrated for Your Profile
            </Badge>
          </div>

          {matchLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="p-5 space-y-3 border-border/70">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-20 w-full" />
                </Card>
              ))}
            </div>
          ) : !matches || matches.length === 0 ? (
            <Card className="p-12 text-center border-dashed border-border/80">
              <Sparkles className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
              <h3 className="text-base font-bold">No AI matches computed yet</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                Click below to compute 5-factor fit rankings across all verified company jobs in your database.
              </p>
              <Button
                className="mt-4 gap-2 text-xs font-semibold rounded-xl"
                onClick={() => qc.invalidateQueries({ queryKey: ['job-matches'] })}
              >
                Compute Match Scores
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((m: any, idx: number) => {
                const fit = m.overallFitScore ?? m.score ?? 85;
                const breakdown = m.breakdown || {};
                const topTargetRole = m.topTargetRole;

                return (
                  <motion.div
                    key={m.jobId || idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                  >
                    <Card
                      className="h-full flex flex-col justify-between border-border/70 shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-200 cursor-pointer group"
                      onClick={() => setSelectedJob(m)}
                    >
                      <CardContent className="p-5 space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            {topTargetRole && (
                              <Badge className="text-[10px] bg-primary/10 text-primary border-primary/20 mb-1">
                                ⭐ Top Target #{topTargetRole.topRank}
                              </Badge>
                            )}
                            <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                              {m.title}
                            </h3>
                            <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 text-primary" />
                              <span className="truncate">{m.company}</span>
                              {m.location && <span className="text-muted-foreground/60">· {m.location}</span>}
                            </p>
                          </div>

                          {/* Fit Score Badge */}
                          <div className="flex flex-col items-end shrink-0">
                            <span
                              className={`text-lg font-black ${
                                fit >= 85
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : fit >= 70
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {fit}%
                            </span>
                            <span className="text-[10px] font-medium text-muted-foreground">Weighted Fit</span>
                          </div>
                        </div>

                        {/* 5-Factor Mini Breakdown */}
                        <div className="grid grid-cols-5 gap-1 p-2 rounded-lg bg-muted/40 border border-border/60 text-[10px] text-center">
                          <div>
                            <span className="block font-bold text-foreground">{breakdown.experienceFit ?? 90}%</span>
                            <span className="text-[9px] text-muted-foreground">Exp (30%)</span>
                          </div>
                          <div>
                            <span className="block font-bold text-foreground">{breakdown.easeOfLanding ?? 85}%</span>
                            <span className="text-[9px] text-muted-foreground">Ease (20%)</span>
                          </div>
                          <div>
                            <span className="block font-bold text-foreground">{breakdown.incomePotential ?? 90}%</span>
                            <span className="text-[9px] text-muted-foreground">Inc (20%)</span>
                          </div>
                          <div>
                            <span className="block font-bold text-foreground">{breakdown.futureGrowth ?? 95}%</span>
                            <span className="text-[9px] text-muted-foreground">Grw (20%)</span>
                          </div>
                          <div>
                            <span className="block font-bold text-foreground">{breakdown.uniquenessAdvantage ?? 80}%</span>
                            <span className="text-[9px] text-muted-foreground">Uniq (10%)</span>
                          </div>
                        </div>

                        {m.rationale && (
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed bg-primary/5 p-2.5 rounded-lg border border-primary/10">
                            "{m.rationale}"
                          </p>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                          <Button
                            size="sm"
                            className="flex-1 h-8 text-xs font-semibold rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTailor(m);
                            }}
                          >
                            <Wand2 className="h-3 w-3" /> Tailor Resume
                          </Button>
                          {m.applyUrl && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs rounded-lg border-border/80"
                              asChild
                              onClick={(e: any) => e.stopPropagation()}
                            >
                              <a href={m.applyUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* STANDARD JOBS EXPLORER */
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>Showing <strong className="text-foreground">{displayJobs.length}</strong> verified job postings</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Direct from Verified ATS Boards
            </span>
          </div>

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="p-5 space-y-3 border-border/70">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-24 w-full" />
                </Card>
              ))}
            </div>
          ) : displayJobs.length === 0 ? (
            <Card className="p-12 text-center border-dashed border-border/80">
              <Briefcase className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <h3 className="text-base font-bold text-foreground">No jobs matching your filter</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Try clearing some filters or click "Discover / Sync Jobs" to fetch new live openings.
              </p>
              <Button
                variant="outline"
                className="mt-4 text-xs font-semibold rounded-xl"
                onClick={() => {
                  setSearch('');
                  setDebouncedSearch('');
                  setWorkMode('ALL');
                  setCompanyCategory('ALL');
                  setCountry('ALL');
                  setQuickFilter('all');
                }}
              >
                Clear All Filters
              </Button>
            </Card>
          ) : viewMode === 'grid' ? (
            /* GRID VIEW */
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayJobs.map((job: any, i: number) => {
                const skills: string[] = Array.isArray(job.skills) ? job.skills : [];

                return (
                  <motion.div
                    key={job.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3) }}
                  >
                    <Card
                      className="h-full flex flex-col justify-between border-border/70 shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-200 cursor-pointer group"
                      onClick={() => setSelectedJob(job)}
                    >
                      <CardContent className="p-5 space-y-3.5">
                        {/* Company & Badges */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-[10px] font-semibold border-primary/30 text-primary bg-primary/5">
                                {job.company}
                              </Badge>
                              {job.workMode === 'REMOTE' && (
                                <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none">
                                  Remote
                                </Badge>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                              {job.title}
                            </h3>
                          </div>
                        </div>

                        {/* Location & Metadata */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-muted-foreground/70" />
                            <span className="truncate max-w-[140px]">{job.location || 'Remote'}</span>
                          </span>
                          {job.employmentType && (
                            <span className="text-[11px] text-muted-foreground/70">
                              · {job.employmentType.replace('_', ' ')}
                            </span>
                          )}
                        </div>

                        {/* Skills Cloud */}
                        {skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {skills.slice(0, 4).map((skill: string) => (
                              <Badge
                                key={skill}
                                variant="secondary"
                                className="text-[10px] font-normal px-2 py-0 bg-muted/60 text-muted-foreground"
                              >
                                {skill}
                              </Badge>
                            ))}
                            {skills.length > 4 && (
                              <span className="text-[10px] text-muted-foreground/60 self-center">
                                +{skills.length - 4}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Description Preview */}
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {job.description || 'Verified job posting from official company career portal.'}
                        </p>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                          <Button
                            size="sm"
                            className="flex-1 h-8 text-xs font-semibold rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTailor(job);
                            }}
                          >
                            <Wand2 className="h-3 w-3" /> Tailor Resume
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs rounded-lg border-border/80 hover:bg-muted"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBookmark(job);
                            }}
                          >
                            <BookmarkPlus className="h-3.5 w-3.5" />
                          </Button>
                          {job.applyUrl && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs rounded-lg border-border/80"
                              asChild
                              onClick={(e: any) => e.stopPropagation()}
                            >
                              <a href={job.applyUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            /* COMPACT LIST VIEW */
            <Card className="border-border/70 shadow-card divide-y divide-border/60 overflow-hidden">
              {displayJobs.map((job: any) => (
                <div
                  key={job.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-4 hover:bg-muted/30 transition-colors cursor-pointer group"
                  onClick={() => setSelectedJob(job)}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary">{job.company}</span>
                      <span className="text-muted-foreground/40">·</span>
                      <span className="text-xs text-muted-foreground">{job.location || 'Remote'}</span>
                      {job.workMode === 'REMOTE' && (
                        <Badge variant="secondary" className="text-[10px] py-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          Remote
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                      {job.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1.5 rounded-lg border-border/80"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTailor(job);
                      }}
                    >
                      <Wand2 className="h-3 w-3 text-primary" />
                      <span>Tailor</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBookmark(job);
                      }}
                    >
                      <BookmarkPlus className="h-4 w-4" />
                    </Button>
                    {job.applyUrl && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 text-xs gap-1 rounded-lg"
                        asChild
                        onClick={(e: any) => e.stopPropagation()}
                      >
                        <a href={job.applyUrl} target="_blank" rel="noopener noreferrer">
                          Apply <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* Slide-Over Detailed Job Reader */}
      <Sheet open={!!selectedJob} onOpenChange={(open) => !open && setSelectedJob(null)}>
        <SheetContent side="right" className="flex flex-col gap-0 p-0 sm:max-w-2xl w-full border-l border-border/80 bg-card">
          <SheetHeader className="px-6 pt-6 pb-4 border-b border-border/70 bg-muted/20">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs font-bold border-primary/30 text-primary bg-primary/5">
                {selectedJob?.company}
              </Badge>
              {selectedJob?.workMode && <Badge variant="secondary">{selectedJob.workMode}</Badge>}
            </div>
            <SheetTitle className="text-xl font-extrabold text-foreground mt-2">
              {selectedJob?.title}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
              <MapPin className="h-3.5 w-3.5" />
              <span>{selectedJob?.location || 'Remote'}</span>
              {selectedJob?.employmentType && <span>· {selectedJob.employmentType}</span>}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-6">
            <div className="space-y-6">
              {/* Job Description Header & Action */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
                    Job Description & Requirements
                  </h3>
                  {(selectedJob?.applyUrl || selectedJob?.sourceUrl) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground rounded-lg"
                      disabled={isScrapingFull}
                      onClick={() => handleScrapeFull(selectedJob.id || selectedJob.jobId)}
                    >
                      {isScrapingFull ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                      <span>Fetch Full Live Webpage</span>
                    </Button>
                  )}
                </div>

                <div className="text-xs sm:text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap font-sans bg-muted/30 p-5 rounded-xl border border-border/70 font-normal">
                  {selectedJob?.description || selectedJob?.jobDescription || 'No description provided for this job.'}
                </div>
              </div>
            </div>
          </ScrollArea>

          <SheetFooter className="p-4 border-t border-border/70 bg-muted/20 flex flex-row items-center gap-3">
            <Button
              className="flex-1 gap-2 rounded-xl text-xs font-semibold h-10 bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={() => {
                handleTailor(selectedJob);
                setSelectedJob(null);
              }}
            >
              <Wand2 className="h-4 w-4" />
              <span>Tailor Resume for This Role</span>
            </Button>
            <Button
              variant="outline"
              className="rounded-xl text-xs font-semibold h-10 border-border/80"
              onClick={() => handleBookmark(selectedJob)}
            >
              <BookmarkPlus className="h-4 w-4" />
            </Button>
            {selectedJob?.applyUrl && (
              <Button asChild variant="secondary" className="rounded-xl text-xs font-semibold h-10 px-4">
                <a href={selectedJob.applyUrl} target="_blank" rel="noopener noreferrer">
                  Apply on Career Portal <ArrowUpRight className="h-4 w-4 ml-1" />
                </a>
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Discover & Sync Dialog */}
      <Dialog open={fetchDialogOpen} onOpenChange={setFetchDialogOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl border-border/80 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-primary" /> Discover & Sync Verified Jobs
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Search verified employer career boards directly or trigger an automatic sync of top tech boards.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">Target Role / Query</label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. AI Solutions Consultant, Product Manager..."
                  value={fetchKeyword}
                  onChange={(e) => setFetchKeyword(e.target.value)}
                  className="text-xs rounded-xl h-10 border-border/80"
                  onKeyDown={(e) => e.key === 'Enter' && handleRunDiscovery(fetchKeyword)}
                />
                <Button
                  className="rounded-xl text-xs font-semibold px-4 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={isFetching}
                  onClick={() => handleRunDiscovery(fetchKeyword)}
                >
                  {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search ATS'}
                </Button>
              </div>
            </div>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border/60" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground text-[10px] font-semibold">Or Sync Public Boards</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-muted/40 border border-border/70 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-foreground">Sync Configured Job Sources</p>
                <p className="text-[11px] text-muted-foreground">Fetch newest postings from Stripe, Figma, GitLab, Remotive...</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-xs font-semibold rounded-lg shrink-0 border-border/80"
                disabled={syncBoardsMut.isPending}
                onClick={() => syncBoardsMut.mutate()}
              >
                {syncBoardsMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Sync All Boards'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-muted-foreground">Loading Jobs Matrix...</div>}>
      <JobsContent />
    </Suspense>
  );
}
