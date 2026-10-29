import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export const metadata = { title: 'Admin Panel' };

export default function AdminPage() {
  return (
    <div className="space-y-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin Panel</h1>
        <p className="text-muted-foreground">System configuration and user management.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Not built yet</CardTitle>
          <CardDescription>Admin UI is pending.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          This screen is a placeholder.
        </CardContent>
      </Card>
    </div>
  );
}
