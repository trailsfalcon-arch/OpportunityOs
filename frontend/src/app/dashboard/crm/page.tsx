'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Users, Mail, Phone, Building2, Plus, Search,
  Calendar, MessageSquare, Tag, ArrowUpRight, CheckCircle2,
  Linkedin, MoreHorizontal, Trash2, X, Loader2, Check,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { crmApi } from '@/lib/api';
import { toast } from 'sonner';

export default function CrmPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'contacts' | 'tasks'>('contacts');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);

  // New Contact State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [tags, setTags] = useState('Hiring Manager');

  // New Task State
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');

  // Queries
  const { data: contacts = [], isLoading: contactsLoading } = useQuery({
    queryKey: ['crm-contacts', search],
    queryFn: () => crmApi.list({ q: search || undefined }),
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['crm-tasks'],
    queryFn: () => crmApi.tasks(),
  });

  // Mutations
  const createContactMut = useMutation({
    mutationFn: () =>
      crmApi.create({
        firstName,
        lastName,
        email,
        phone,
        company,
        title,
        linkedinUrl,
        tags: [tags],
      }),
    onSuccess: () => {
      toast.success('Contact added to CRM!');
      setAddOpen(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setCompany('');
      setTitle('');
      setLinkedinUrl('');
      qc.invalidateQueries({ queryKey: ['crm-contacts'] });
    },
    onError: () => toast.error('Failed to create contact'),
  });

  const deleteContactMut = useMutation({
    mutationFn: (id: string) => crmApi.delete(id),
    onSuccess: () => {
      toast.success('Contact removed');
      qc.invalidateQueries({ queryKey: ['crm-contacts'] });
    },
    onError: () => toast.error('Failed to delete contact'),
  });

  const createTaskMut = useMutation({
    mutationFn: () =>
      crmApi.createTask({
        title: taskTitle,
        dueDate: taskDueDate || undefined,
      }),
    onSuccess: () => {
      toast.success('Task created!');
      setTaskOpen(false);
      setTaskTitle('');
      qc.invalidateQueries({ queryKey: ['crm-tasks'] });
    },
    onError: () => toast.error('Failed to create task'),
  });

  const toggleTaskMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      crmApi.updateTask(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['crm-tasks'] }),
  });

  const deleteTaskMut = useMutation({
    mutationFn: (id: string) => crmApi.deleteTask(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['crm-tasks'] }),
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              CRM & Executive Contacts
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              Live Network Manager
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Track hiring managers, founders, enterprise decision-makers, and follow-up tasks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="text-xs font-semibold rounded-xl h-9 border-border/80"
            onClick={() => setTaskOpen(true)}
          >
            <Calendar className="h-3.5 w-3.5 mr-1.5 text-primary" />
            <span>New Task</span>
          </Button>
          <Button
            className="gap-2 rounded-xl text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span>Add Contact</span>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-4">
        <TabsList className="h-9 p-1 bg-muted/60 border border-border/70 rounded-xl">
          <TabsTrigger value="contacts" className="text-xs font-semibold rounded-lg px-3">
            Contacts ({contacts.length})
          </TabsTrigger>
          <TabsTrigger value="tasks" className="text-xs font-semibold rounded-lg px-3">
            Tasks & Follow-Ups ({tasks.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="space-y-4">
          {/* Search Bar */}
          <Card className="border-border/70 shadow-card">
            <CardContent className="p-3.5">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search contacts by name, role, or company..."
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

          {/* Contacts List */}
          {contactsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-muted/40 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : contacts.length === 0 ? (
            <Card className="p-12 text-center border-dashed border-border/80">
              <Users className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <h3 className="text-base font-bold text-foreground">No contacts yet</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Save recruiters, founders, or enterprise stakeholders to manage communications.
              </p>
              <Button className="mt-4 text-xs font-semibold rounded-xl" onClick={() => setAddOpen(true)}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add First Contact
              </Button>
            </Card>
          ) : (
            <Card className="border-border/70 shadow-card divide-y divide-border/60 overflow-hidden bg-card">
              {contacts.map((c: any) => {
                const initials = `${c.firstName?.[0] || ''}${c.lastName?.[0] || ''}`;
                return (
                  <div
                    key={c.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-4 hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                        {initials || 'C'}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-foreground truncate">
                            {c.firstName} {c.lastName || ''}
                          </h3>
                          {c.tags?.map((t: string) => (
                            <Badge key={t} variant="outline" className="text-[10px] py-0 border-border/80 text-muted-foreground">
                              {t}
                            </Badge>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {c.title ? `${c.title} · ` : ''}
                          {c.company ? <strong className="text-foreground">{c.company}</strong> : 'Independent'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {c.email && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs gap-1.5 rounded-lg border-border/80"
                          asChild
                        >
                          <a href={`mailto:${c.email}`}>
                            <Mail className="h-3 w-3" /> Email
                          </a>
                        </Button>
                      )}
                      {c.linkedinUrl && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                          asChild
                        >
                          <a href={c.linkedinUrl.startsWith('http') ? c.linkedinUrl : `https://${c.linkedinUrl}`} target="_blank" rel="noopener noreferrer">
                            <Linkedin className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                        onClick={() => deleteContactMut.mutate(c.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          {tasks.length === 0 ? (
            <Card className="p-12 text-center border-dashed border-border/80">
              <Calendar className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <h3 className="text-base font-bold text-foreground">No tasks scheduled</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Create follow-up reminders, interview preparation tasks, or contract milestones.
              </p>
              <Button className="mt-4 text-xs font-semibold rounded-xl" onClick={() => setTaskOpen(true)}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Task
              </Button>
            </Card>
          ) : (
            <Card className="border-border/70 shadow-card divide-y divide-border/60 overflow-hidden bg-card">
              {tasks.map((t: any) => {
                const isDone = t.status === 'DONE';
                return (
                  <div key={t.id} className="flex items-center justify-between p-4 gap-3 hover:bg-muted/30">
                    <div className="flex items-center gap-3">
                      <Button
                        size="sm"
                        variant={isDone ? 'secondary' : 'outline'}
                        className={`h-6 w-6 p-0 rounded-full ${isDone ? 'bg-emerald-500 text-white' : ''}`}
                        onClick={() => toggleTaskMut.mutate({ id: t.id, status: isDone ? 'TODO' : 'DONE' })}
                      >
                        {isDone && <Check className="h-3.5 w-3.5" />}
                      </Button>
                      <span className={`text-xs font-medium ${isDone ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                        {t.title}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteTaskMut.mutate(t.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                );
              })}
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Contact Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border/80 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Add Executive Contact
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Add a contact to track meetings, notes, and relationship milestones.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">First Name *</label>
                <Input
                  placeholder="e.g. Vikram"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Last Name</label>
                <Input
                  placeholder="e.g. Sethi"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Company</label>
                <Input
                  placeholder="e.g. Stripe"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Title / Role</label>
                <Input
                  placeholder="e.g. VP of Product"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Email Address</label>
              <Input
                placeholder="e.g. vikram@stripe.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="text-xs rounded-xl h-9 border-border/80"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">LinkedIn Profile URL</label>
                <Input
                  placeholder="linkedin.com/in/..."
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  className="text-xs rounded-xl h-9 border-border/80"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Relationship Tag</label>
                <Input
                  placeholder="e.g. Hiring Manager"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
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
              disabled={createContactMut.isPending || !firstName}
              onClick={() => createContactMut.mutate()}
            >
              {createContactMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Contact'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Task Dialog */}
      <Dialog open={taskOpen} onOpenChange={setTaskOpen}>
        <DialogContent className="sm:max-w-sm rounded-2xl border-border/80 bg-card p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Create Task
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Task Description *</label>
              <Input
                placeholder="e.g. Follow up with Stripe recruiter on Monday"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                className="text-xs rounded-xl h-9 border-border/80"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="text-xs rounded-xl h-8.5" onClick={() => setTaskOpen(false)}>
              Cancel
            </Button>
            <Button
              className="text-xs rounded-xl h-8.5 bg-primary text-primary-foreground font-semibold"
              disabled={createTaskMut.isPending || !taskTitle}
              onClick={() => createTaskMut.mutate()}
            >
              Save Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
