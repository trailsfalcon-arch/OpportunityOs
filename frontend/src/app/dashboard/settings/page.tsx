import { IntegrationsForm } from '@/components/features/settings/integrations-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings2, Cpu, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your workspace configuration and APIs.</p>
      </div>

      <Tabs defaultValue="integrations" className="space-y-6">
        <TabsList className="bg-transparent border-b rounded-none w-full justify-start h-auto p-0 gap-6">
          <TabsTrigger value="integrations" className="data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none border-b-2 border-transparent rounded-none px-0 py-2">
            Integrations
          </TabsTrigger>
          <TabsTrigger value="account" className="data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none border-b-2 border-transparent rounded-none px-0 py-2">
            Account
          </TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="space-y-6 outline-none">
          {/* AI Shortcut */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div>
                <h3 className="font-semibold flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-primary" />
                  AI Models & LLMs
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Configure OpenAI, Groq, local Ollama, and other LLMs that power your agents.
                </p>
              </div>
              <Link href="/dashboard/profile">
                <Button variant="default">Go to AI Configuration</Button>
              </Link>
            </CardContent>
          </Card>

          <IntegrationsForm />
        </TabsContent>

        <TabsContent value="account" className="outline-none">
          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>Your personal account information.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Account settings are placeholder for now. 
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
