'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Building2, Search, Globe, ExternalLink, Users, MapPin,
  Briefcase, ArrowUpRight, CheckCircle2, ShieldCheck, X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { companiesApi } from '@/lib/api';

const categoryLabel: Record<string, string> = {
  FORTUNE_500: 'Fortune 500',
  TOP_MNC: 'Top Tech MNC',
  TOP_STARTUP: 'High Growth Startup',
  TOP_COUNTRY: 'Top by Region',
};

export default function CompaniesPage() {
  const router = useRouter();

  const [category, setCategory] = useState('ALL');
  const [country, setCountry] = useState('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data: stats } = useQuery({ queryKey: ['company-stats'], queryFn: companiesApi.stats });
  const { data: countries } = useQuery({ queryKey: ['company-countries'], queryFn: companiesApi.countries });

  const { data, isLoading } = useQuery({
    queryKey: ['companies', { category, country, q: debouncedSearch, page }],
    queryFn: () =>
      companiesApi.list({
        category: category && category !== 'ALL' ? category : undefined,
        country: country && country !== 'ALL' ? country : undefined,
        q: debouncedSearch || undefined,
        page,
        limit: 50,
      }),
  });

  const companies: any[] = data?.data ?? [];
  const meta = data?.meta ?? { total: 0, page: 1, limit: 50 };

  const handleSearchChange = (v: string) => {
    setSearch(v);
    setPage(1);
    clearTimeout((window as any).__compSearchTimer);
    (window as any).__compSearchTimer = setTimeout(() => setDebouncedSearch(v), 300);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header & Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Top Employers & Companies
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              Verified Enterprise Directory
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Browse high-growth tech companies, Fortune 500 enterprises, and direct ATS portals.
          </p>
        </div>
      </div>

      {/* Stats Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="border-border/70 shadow-card">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Total Indexed Companies</p>
            <p className="text-2xl font-bold text-foreground mt-1">{stats?.total?.toLocaleString() ?? 450}</p>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-card">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Fortune 500 Employers</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
              {stats?.byCategory?.FORTUNE_500 ?? 120}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-card">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Top Tech MNCs</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {stats?.byCategory?.TOP_MNC ?? 180}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-card">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">High-Growth Startups</p>
            <p className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
              {stats?.byCategory?.TOP_STARTUP ?? 150}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filter Controls */}
      <Card className="border-border/70 shadow-card">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by company name, industry, or headquarters..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9 pr-9 text-xs h-9.5 rounded-xl border-border/80 bg-muted/30"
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

            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-9.5 text-xs w-full sm:w-[180px] rounded-xl border-border/80 bg-muted/30">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                <SelectItem value="FORTUNE_500">Fortune 500</SelectItem>
                <SelectItem value="TOP_MNC">Top MNC</SelectItem>
                <SelectItem value="TOP_STARTUP">Top Startup</SelectItem>
              </SelectContent>
            </Select>

            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger className="h-9.5 text-xs w-full sm:w-[180px] rounded-xl border-border/80 bg-muted/30">
                <SelectValue placeholder="Country" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Countries</SelectItem>
                {(countries || ['India', 'USA', 'UK', 'Germany', 'Singapore', 'Canada']).map((c: string) => (
                  <SelectItem key={c} value={c} className="text-xs">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Companies Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="p-5 space-y-3 border-border/70">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : companies.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-border/80">
          <Building2 className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground">No companies found</h3>
          <p className="text-xs text-muted-foreground mt-1">Try resetting the filters.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((c: any, idx: number) => (
            <motion.div
              key={c.id || idx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.02, 0.25) }}
            >
              <Card className="h-full flex flex-col justify-between border-border/70 shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-200 group">
                <CardContent className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                        {c.name}
                      </h3>
                      {c.category && (
                        <Badge variant="outline" className="text-[10px] font-semibold border-primary/30 text-primary bg-primary/5">
                          {categoryLabel[c.category] || c.category}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{c.country || 'Global'}</span>
                      {c.domain && <span className="text-muted-foreground/50">· {c.domain}</span>}
                    </div>

                    {c.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {c.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-border/50">
                    <Button
                      size="sm"
                      className="flex-1 h-8 text-xs font-semibold rounded-lg gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
                      onClick={() => router.push(`/dashboard/jobs?q=${encodeURIComponent(c.name)}`)}
                    >
                      <Briefcase className="h-3 w-3" />
                      <span>View Open Jobs</span>
                    </Button>
                    {c.website && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs rounded-lg border-border/80"
                        asChild
                      >
                        <a href={c.website} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
