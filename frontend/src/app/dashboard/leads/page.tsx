'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Target, Building2, Search, Globe, Plus, Sparkles,
  ExternalLink, ArrowUpRight, CheckCircle2, AlertCircle, Loader2,
  Mail, Phone, ShieldCheck, Filter, Trash2, X, Copy, Wand2, Send,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { leadsApi } from '@/lib/api';
import { toast } from 'sonner';

export default function LeadsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [auditingId, setAuditingId] = useState<string | null>(null);
  const [pitchingId, setPitchingId] = useState<string | null>(null);
  const [pitchData, setPitchData] = useState<any>(null);
  const [pitchModalOpen, setPitchModalOpen] = useState(false);

  // New Lead Form State
  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('Travel Tech / B2B SaaS');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('8500');

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['leads', search],
    queryFn: () => leadsApi.list({ q: search || undefined }),
  });

  const createMut = useMutation({
    mutationFn: () =>
      leadsApi.create({
        companyName,
        website,
        industry,
        contactName,
        contactEmail,
        estimatedValue: Number(estimatedValue),
      }),
    onSuccess: () => {
      toast.success('Lead added successfully!');
      setAddOpen(false);
      setCompanyName('');
      setWebsite('');
      setContactName('');
      setContactEmail('');
      qc.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed to create lead'),
  });

  const auditMut = useMutation({
    mutationFn: (id: string) => leadsApi.audit(id),
    onSuccess: (res: any) => {
      toast.success(`Audit complete! Score: ${res.score}%, estimated: $${res.estimatedValue}/mo`);
      setAuditingId(null);
      qc.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (e: any) => {
      toast.error(e.response?.data?.message || 'Audit failed');
      setAuditingId(null);
    },
  });

  const pitchMut = useMutation({
    mutationFn: (id: string) => leadsApi.pitch(id),
    onSuccess: (res: any) => {
      setPitchData(res);
      setPitchModalOpen(true);
      setPitchingId(null);
      toast.success('Generated tailored executive pitch!');
    },
    onError: (e: any) => {
      toast.error(e.response?.data?.message || 'Pitch generation failed');
      setPitchingId(null);
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => leadsApi.delete(id),
    onSuccess: () => {
      toast.success('Lead removed');
      qc.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: () => toast.error('Failed to delete lead'),
  });

  const handleRunAudit = (lead: any) => {
    if (!lead.website) {
      toast.error('Please add a website to this lead before auditing.');
      return;
    }
    setAuditingId(lead.id);
    const toastId = toast.loading(`Auditing tech stack for ${lead.companyName}...`);
    auditMut.mutate(lead.id, {
      onSettled: () => toast.dismiss(toastId),
    });
  };

  const handleDraftPitch = (lead: any) => {
    setPitchingId(lead.id);
    pitchMut.mutate(lead.id);
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Business Leads & Tech Audit Pipeline
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              Live Database Connected
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Identify target companies, run automated website/tech audits, and generate high-converting executive pitches.
          </p>
        </div>

        <Button
          className="gap-2 rounded-xl text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="h-4 w-4" />
          <span>Add Target Company</span>
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="border-border/70 shadow-card">
        <CardContent className="p-3.5">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search leads by company, industry, or contact person..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-9 text-xs h-9.5 rounded-xl border-border/80 bg-muted/30"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Leads Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="p-5 space-y-3 border-border/70">
              <div className="h-5 w-3/4 bg-muted/60 rounded animate-pulse" />
              <div className="h-4 w-1/2 bg-muted/60 rounded animate-pulse" />
              <div className="h-20 w-full bg-muted/60 rounded animate-pulse" />
            </Card>
          ))}
        </div>
      ) : leads.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-border/80">
          <Target className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground">No leads in pipeline yet</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Click <strong>"Add Target Company"</strong> to track a prospect and run instant AI website audits.
          </p>
          <Button className="mt-4 text-xs font-semibold rounded-xl" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Add First Lead
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {leads.map((lead: any, idx: number) => {
            const audit = lead.audit || {};
            const opportunities = Array.isArray(audit.opportunities) ? audit.opportunities : [];

            return (
              <motion.div
                key={lead.id || idx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <Card className="h-full flex flex-col justify-between border-border/70 shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-200 group">
                  <CardContent className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                            {lead.companyName}
                          </h3>
                          <span className="text-xs text-muted-foreground">{lead.industry}</span>
                        </div>
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none text-[10px] font-bold">
                          {lead.score ?? 75}% Score
                        </Badge>
                      </div>

                      {lead.website && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Globe className="h-3.5 w-3.5 text-primary" />
                          <a
                            href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline text-primary/80 truncate max-w-[200px]"
                          >
                            {lead.website.replace(/^https?:\/\//, '')}
                          </a>
                        </div>
                      )}

                      {/* Audit Note / Summary */}
                      <p className="text-xs text-muted-foreground leading-relaxed bg-muted/30 p-2.5 rounded-lg border border-border/50">
                        {audit.summary || lead.notes || 'Click "Run AI Tech Audit" to inspect tech stack and automation opportunities.'}
                      </p>

                      {/* Opportunities list if audited */}
                      {opportunities.length > 0 && (
                        <div className="space-y-1 pt-1">
                          <span className="text-[10px] font-bold text-foreground uppercase tracking-wider">
                            Identified Opportunities:
                          </span>
                          <ul className="text-[11px] text-muted-foreground space-y-1">
                            {opportunities.slice(0, 2).map((opp: string, i: number) => (
                              <li key={i} className="flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                                <span className="truncate">{opp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="pt-2 flex items-center justify-between text-xs font-medium border-t border-border/50">
                        <span className="text-muted-foreground">Est. Deal Value:</span>
                        <span className="font-bold text-foreground font-mono">
                          ${(lead.estimatedValue || 5000).toLocaleString()}/mo
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-border/50">
                      <Button
                        size="sm"
                        className="flex-1 h-8 text-xs font-semibold rounded-lg gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
                        disabled={auditingId === lead.id || auditMut.isPending}
                        onClick={() => handleRunAudit(lead)}
                      >
                        {auditingId === lead.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                        <span>AI Tech Audit</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-semibold rounded-lg gap-1 border-border/80 text-foreground hover:bg-primary/5"
                        disabled={pitchingId === lead.id || pitchMut.isPending}
                        onClick={() => handleDraftPitch(lead)}
                      >
                        {pitchingId === lead.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3 text-primary" />}
                        <span>Pitch</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                        onClick={() => deleteMut.mutate(lead.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Outreach Pitch Modal */}
      <Dialog open={pitchModalOpen} onOpenChange={setPitchModalOpen}>
        <DialogContent className="sm:max-w-xl rounded-2xl border-border/80 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Send className="h-5 w-5 text-primary" /> Tailored Executive Outreach Pitch
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Calibrated to company's tech audit gaps and your 15+ years experience.
            </DialogDescription>
          </DialogHeader>

          {pitchData && (
            <Tabs defaultValue="email" className="space-y-4 py-2">
              <TabsList className="h-9 p-1 bg-muted/60 border border-border/70 rounded-xl grid grid-cols-2">
                <TabsTrigger value="email" className="text-xs font-semibold rounded-lg">
                  Cold Email Pitch
                </TabsTrigger>
                <TabsTrigger value="inmail" className="text-xs font-semibold rounded-lg">
                  LinkedIn InMail
                </TabsTrigger>
              </TabsList>

              <TabsContent value="email" className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Subject Line</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 text-[11px] gap-1 text-primary"
                      onClick={() => handleCopy(pitchData.subject, 'Subject')}
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </Button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/70 text-xs font-medium">
                    {pitchData.subject}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Email Body</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 text-[11px] gap-1 text-primary"
                      onClick={() => handleCopy(pitchData.emailBody, 'Email Body')}
                    >
                      <Copy className="h-3 w-3" /> Copy Body
                    </Button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/70 text-xs leading-relaxed whitespace-pre-wrap">
                    {pitchData.emailBody}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="inmail" className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Short InMail Message (&lt; 100 words)</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 text-[11px] gap-1 text-primary"
                      onClick={() => handleCopy(pitchData.inmail, 'InMail')}
                    >
                      <Copy className="h-3 w-3" /> Copy InMail
                    </Button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/70 text-xs leading-relaxed whitespace-pre-wrap">
                    {pitchData.inmail}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter className="pt-2">
            <Button variant="outline" className="text-xs rounded-xl h-9" onClick={() => setPitchModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Lead Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border/80 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" /> Add Target Company Lead
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Add a prospect to your consulting and enterprise sales pipeline.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Company Name *</label>
              <Input
                placeholder="e.g. NextGen Travel Solutions"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="text-xs rounded-xl h-9 border-border/80"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Website URL *</label>
              <Input
                placeholder="e.g. nextgentravel.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="text-xs rounded-xl h-9 border-border/80"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Industry</label>
                <Input
                  placeholder="e.g. Travel Tech / SaaS"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Est. Monthly Value ($)</label>
                <Input
                  type="number"
                  placeholder="8500"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Contact Person</label>
                <Input
                  placeholder="e.g. Sarah Lin"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Contact Email</label>
                <Input
                  placeholder="e.g. sarah@company.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" className="text-xs rounded-xl h-9" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              className="text-xs rounded-xl h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              disabled={createMut.isPending || !companyName}
              onClick={() => createMut.mutate()}
            >
              {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Lead'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
