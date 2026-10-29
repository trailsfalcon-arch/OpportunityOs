'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Globe, FileText, Plus, Sparkles, DollarSign, Clock,
  CheckCircle2, ArrowUpRight, Copy, Wand2, ShieldCheck,
  Trash2, Loader2, X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { freelanceApi } from '@/lib/api';
import { toast } from 'sonner';

export default function FreelancePage() {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<any>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [proposedRate, setProposedRate] = useState('8500');
  const [brief, setBrief] = useState('');

  const { data: proposals = [], isLoading } = useQuery({
    queryKey: ['freelance-proposals'],
    queryFn: () => freelanceApi.list(),
  });

  const generateMut = useMutation({
    mutationFn: () =>
      freelanceApi.generate({
        title,
        client,
        proposedRate: Number(proposedRate),
        brief,
      }),
    onSuccess: (res: any) => {
      toast.success('AI drafted consulting proposal!');
      setAddOpen(false);
      setTitle('');
      setClient('');
      setBrief('');
      setSelectedProposal(res);
      qc.invalidateQueries({ queryKey: ['freelance-proposals'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Proposal generation failed'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => freelanceApi.delete(id),
    onSuccess: () => {
      toast.success('Proposal deleted');
      qc.invalidateQueries({ queryKey: ['freelance-proposals'] });
    },
    onError: () => toast.error('Failed to delete proposal'),
  });

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied proposal text to clipboard!');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Freelance & Consulting Proposals
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              Live Proposal Studio
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Track advisory engagements, client proposals, and generate outcome-driven consulting pitches.
          </p>
        </div>

        <Button
          className="gap-2 rounded-xl text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="h-4 w-4" />
          <span>New Proposal</span>
        </Button>
      </div>

      {/* Proposals Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-40 bg-muted/40 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : proposals.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-border/80">
          <Globe className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground">No proposals drafted yet</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Click <strong>"New Proposal"</strong> and enter a project brief to generate a complete consulting pitch with deliverables.
          </p>
          <Button className="mt-4 text-xs font-semibold rounded-xl" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Draft First Proposal
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {proposals.map((p: any, idx: number) => (
            <motion.div
              key={p.id || idx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <Card
                className="h-full flex flex-col justify-between border-border/70 shadow-card hover:shadow-card-hover hover:border-primary/40 transition-all duration-200 group cursor-pointer"
                onClick={() => setSelectedProposal(p)}
              >
                <CardContent className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="outline" className="text-[10px] border-primary/30 text-primary bg-primary/5 font-semibold">
                        {(p.status || 'DISCOVERED').replace('_', ' ')}
                      </Badge>
                      <span className="text-xs font-mono font-bold text-foreground">
                        ${(p.proposedRate || 8500).toLocaleString()} {p.currency || 'USD'}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {p.title}
                    </h3>

                    {p.client && (
                      <p className="text-xs font-semibold text-muted-foreground">
                        Client: <strong className="text-foreground">{p.client}</strong>
                      </p>
                    )}

                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed bg-muted/30 p-2.5 rounded-lg border border-border/50">
                      {p.proposalText?.slice(0, 180) || 'Click to view full structured proposal content.'}...
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-border/50">
                    <Button
                      size="sm"
                      className="flex-1 h-8 text-xs font-semibold rounded-lg gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProposal(p);
                      }}
                    >
                      <FileText className="h-3 w-3" />
                      <span>View Proposal</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMut.mutate(p.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Slide-Over Proposal Reader Sheet */}
      <Sheet open={!!selectedProposal} onOpenChange={(open) => !open && setSelectedProposal(null)}>
        <SheetContent side="right" className="flex flex-col gap-0 p-0 sm:max-w-2xl w-full border-l border-border/80 bg-card">
          <SheetHeader className="px-6 pt-6 pb-4 border-b border-border/70 bg-muted/20">
            <div className="flex items-center justify-between">
              <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                {selectedProposal?.status?.replace('_', ' ') || 'PROPOSAL'}
              </Badge>
              <span className="text-xs font-mono font-bold">
                ${(selectedProposal?.proposedRate || 8500).toLocaleString()} USD
              </span>
            </div>
            <SheetTitle className="text-xl font-extrabold text-foreground mt-2">
              {selectedProposal?.title}
            </SheetTitle>
            {selectedProposal?.client && (
              <SheetDescription className="text-xs text-muted-foreground">
                Prepared for: {selectedProposal.client}
              </SheetDescription>
            )}
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-6">
            <div className="text-xs sm:text-sm leading-relaxed text-foreground whitespace-pre-wrap font-sans bg-muted/30 p-5 rounded-xl border border-border/70">
              {selectedProposal?.proposalText || 'No proposal text available.'}
            </div>
          </ScrollArea>

          <SheetFooter className="p-4 border-t border-border/70 bg-muted/20 flex flex-row items-center gap-3">
            <Button
              className="flex-1 gap-2 rounded-xl text-xs font-semibold h-10 bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={() => handleCopy(selectedProposal?.proposalText || '')}
            >
              <Copy className="h-4 w-4" />
              <span>Copy Full Proposal</span>
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* New Proposal AI Generation Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl border-border/80 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-primary" /> Draft Consulting Proposal with AI
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Provide the project requirements. AI will write a complete phased architecture & proposal.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Project Title *</label>
              <Input
                placeholder="e.g. AI Customer Operations & Booking Automation"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-xs rounded-xl h-9 border-border/80"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Client Name</label>
                <Input
                  placeholder="e.g. Apex Holiday Group"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Budget / Rate ($)</label>
                <Input
                  type="number"
                  placeholder="8500"
                  value={proposedRate}
                  onChange={(e) => setProposedRate(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Client Requirements / Problem Brief *</label>
              <Textarea
                placeholder="Paste client requirements or problem statement (e.g. Need WhatsApp AI automation integrated with custom booking portal to handle 500+ inquiries daily)..."
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                className="min-h-[120px] text-xs rounded-xl bg-muted/30 border-border/80"
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" className="text-xs rounded-xl h-9" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              className="text-xs rounded-xl h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-1.5"
              disabled={generateMut.isPending || !title || !brief}
              onClick={() => generateMut.mutate()}
            >
              {generateMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>Generate Proposal</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
