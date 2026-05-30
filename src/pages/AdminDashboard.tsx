import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, AlertCircle, Activity } from 'lucide-react';
import { apiClient } from '@/services/apiClient';

interface ApiStatus {
    configured: boolean;
    name: string;
    requiresKey: boolean;
}

interface StatusResponse {
    apis: Record<string, ApiStatus>;
    server: {
        nodeEnv: string;
        uptime: number;
    };
}

const AdminDashboard = () => {
    const [status, setStatus] = useState<StatusResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadStatus();
        const interval = setInterval(loadStatus, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, []);

    const loadStatus = async () => {
        try {
            const data = await apiClient.getStatus();
            setStatus(data);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load status');
        } finally {
            setLoading(false);
        }
    };

    const getStatusIcon = (api: ApiStatus) => {
        if (api.configured) {
            return <CheckCircle2 className="h-5 w-5 text-green-500" />;
        }
        if (api.requiresKey) {
            return <XCircle className="h-5 w-5 text-red-500" />;
        }
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    };

    const getStatusBadge = (api: ApiStatus) => {
        if (api.configured) {
            return <Badge variant="default" className="bg-green-500">Connected</Badge>;
        }
        if (api.requiresKey) {
            return <Badge variant="destructive">Missing Key</Badge>;
        }
        return <Badge variant="secondary">Optional</Badge>;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Activity className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6">
                <Card className="border-destructive">
                    <CardHeader>
                        <CardTitle className="text-destructive">Error</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p>{error}</p>
                        <p className="text-sm text-muted-foreground mt-2">
                            Make sure the backend server is running on port 3001
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-4xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-muted-foreground">
                    Monitor API connectivity and server health
                </p>
            </div>

            {/* Server Info */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Server Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Environment:</span>
                        <Badge variant="outline">{status?.server.nodeEnv}</Badge>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Uptime:</span>
                        <span className="text-sm font-mono">
                            {Math.floor((status?.server.uptime ?? 0) / 60)}m {Math.floor((status?.server.uptime ?? 0) % 60)}s
                        </span>
                    </div>
                </CardContent>
            </Card>

            {/* API Status Grid */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">API Connections</CardTitle>
                    <CardDescription>
                        Status of all configured API integrations
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {status?.apis && Object.entries(status.apis).map(([key, api]) => (
                            <div
                                key={key}
                                className="flex items-center justify-between p-3 rounded-lg border"
                            >
                                <div className="flex items-center gap-3">
                                    {getStatusIcon(api)}
                                    <div>
                                        <p className="font-medium">{api.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {api.requiresKey ? 'Requires API key' : 'No key required'}
                                        </p>
                                    </div>
                                </div>
                                {getStatusBadge(api)}
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Configuration Instructions */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Configuration</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">
                        To configure missing API keys, add them to your <code className="px-1 py-0.5 bg-muted rounded">.env</code> file:
                    </p>
                    <pre className="text-xs bg-muted p-3 rounded overflow-x-auto">
                        {`SCIENCEDIRECT_API_KEY=your_key_here
CORE_API_KEY=your_key_here
LLAMAPARSE_API_KEY=your_key_here
CLAUDE_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here`}
                    </pre>
                </CardContent>
            </Card>
        </div>
    );
};

export default AdminDashboard;
