import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Spinner, Alert, Card, Badge } from '@/components/ui';
import { api } from '@/api/axios';

const OK_STATES = ['up', 'enabled', 'configured', 'healthy', 'connected'];
const REFRESH_MS = 30000;

function StatusDot({ status }: { status: string }) {
  const ok = OK_STATES.includes(status);
  const warn = status === 'skip' || status === 'degraded' || status === 'missing';
  const color = ok ? 'bg-success' : warn ? 'bg-warning' : 'bg-danger';
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}

function Stat({ label, value, hint }: { label: string; value?: string | number; hint?: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-text-muted uppercase tracking-wider">{label}</p>
      <p className="mt-0.5 truncate text-sm font-semibold text-text">{value ?? '—'}</p>
      {hint && <p className="mt-0.5 truncate text-[10px] text-text-muted">{hint}</p>}
    </div>
  );
}

function Detail({
  label,
  value,
  mono,
  wrap,
}: {
  label: string;
  value?: string | number;
  mono?: boolean;
  wrap?: boolean;
}) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div className="flex justify-between gap-3">
      <dt className="shrink-0 text-xs text-text-muted">{label}</dt>
      <dd
        className={`text-right text-xs text-text ${mono ? 'font-mono' : ''} ${
          wrap ? 'min-w-0 whitespace-normal break-all' : 'truncate'
        }`}
        title={String(value)}
      >
        {value}
      </dd>
    </div>
  );
}

function ServiceCard({ title, status, children }: { title: string; status: string; children: React.ReactNode }) {
  const ok = OK_STATES.includes(status);
  const warn = status === 'skip' || status === 'degraded' || status === 'missing';
  
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-text">{title}</h3>
        <div className="flex items-center gap-2">
          <StatusDot status={status} />
          <Badge variant={ok ? 'success' : warn ? 'default' : 'danger'}>
            {status || 'unknown'}
          </Badge>
        </div>
      </div>
      <dl className="space-y-2 text-sm">{children}</dl>
    </Card>
  );
}

export default function HealthPage() {
  const [searchParams] = useSearchParams();
  const access = searchParams.get('access');

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const inFlight = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (!access) {
      setErrorMsg('Access hash missing in URL');
      setLoading(false);
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    if (!silent) setLoading(true);

    try {
      const res = await api.get(`/school/health?access=${encodeURIComponent(access)}`);
      const payload = res.data?.data ?? res.data;
      
      if (payload) {
        setData(payload);
        setLastUpdated(new Date());
        setErrorMsg(null);
      }
    } catch (err: any) {
      if (!silent) {
        setErrorMsg(err.message || 'Failed to load health data');
      }
    } finally {
      inFlight.current = false;
      if (!silent) setLoading(false);
    }
  }, [access]);

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-3 py-20 text-center">
        <Alert variant="danger" title="Health Unavailable">
          {errorMsg || 'Could not reach the health endpoint.'}
        </Alert>
      </div>
    );
  }

  const { server, database, redis, mpesa, paystack, cloudinary, hdmBridge, livekit, nexguard, maintenance, counts, version, socket, cors } = data;
  const mem = server?.memory || {};
  const cpu = server?.cpu || {};
  const isHealthy = data.status === 'healthy';

  // Calculate Services Up count
  const services = [database, redis, mpesa, paystack, cloudinary, hdmBridge, livekit, nexguard, socket, cors];
  const upCount = services.filter(s => s && OK_STATES.includes(s.status)).length;
  const totalServices = services.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-text">System Health</h1>
            <Badge variant={isHealthy ? 'success' : 'warning'}>{data.status}</Badge>
            <Badge variant="info">{upCount}/{totalServices} services up</Badge>
            <Badge variant="default">{version?.name}</Badge>
          </div>
          {lastUpdated && (
            <p className="mt-1 text-xs text-text-muted">
              Updated {lastUpdated.toLocaleTimeString()} · auto-refresh 30s
            </p>
          )}
        </div>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text">{server?.url || 'API server'}</span>
          </div>
          <div className="flex items-center gap-2">
            <StatusDot status={server?.status} />
            <Badge variant="success">{server?.status || 'unknown'}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="App" value={server?.appName} />
          <Stat label="Version" value={version?.version} />
          <Stat label="Node" value={server?.node} />
          <Stat label="Environment" value={server?.env} />
          <Stat label="Platform" value={server?.platformFull} />
          <Stat label="Uptime" value={server?.uptimeHuman} />
          <Stat label="Started" value={server?.startedAt ? new Date(server.startedAt).toLocaleString() : '—'} />
          <Stat label="PID" value={server?.pid} />
          <Stat label="CPU" value={`${cpu.cores ?? 0} cores`} hint={cpu.model} />
          <Stat label="Memory (RSS)" value={`${mem.rssMb ?? 0} MB`} hint={`heap ${mem.heapUsedMb ?? 0}/${mem.heapTotalMb ?? 0} MB`} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <ServiceCard title="MongoDB" status={database?.status}>
          <Detail label="Database" value={database?.database} />
          <Detail label="Host" value={database?.host} mono />
          <Detail label="Collections" value={database?.collections} />
          <Detail label="Documents" value={database?.documents?.toLocaleString()} />
          {database?.pingMs != null && <Detail label="Ping" value={`${database.pingMs} ms`} />}
        </ServiceCard>

        <ServiceCard title="Redis" status={redis?.status}>
          <Detail label="Enabled" value={redis?.enabled ? 'Yes' : 'No'} />
          <Detail label="Host" value={redis?.host} mono />
          {redis?.pingMs != null && <Detail label="Ping" value={`${redis.pingMs} ms`} />}
        </ServiceCard>

        <ServiceCard title="M-Pesa STK" status={mpesa?.status || 'unknown'}>
          <Detail label="Environment" value={mpesa?.environment} />
          <Detail label="Base URL" value={mpesa?.baseUrl} mono wrap />
          <Detail label="Transaction type" value={mpesa?.transactionType} />
          <Detail label="Shortcode" value={mpesa?.shortcode} />
          <Detail label="Till number" value={mpesa?.tillNumber} />
          <Detail label="Callback URL" value={mpesa?.callbackUrl} mono wrap />
          <Detail label="Missing variables" value={mpesa?.missingVariables?.join(', ')} wrap />
        </ServiceCard>

        <ServiceCard title="Paystack" status={paystack?.status || 'unknown'}>
          <Detail label="Environment" value={paystack?.environment} />
          <Detail label="Secret key" value={paystack?.secretKeyConfigured ? 'Configured' : 'Missing'} />
          <Detail label="Customer return URL" value={paystack?.callbackUrl} mono wrap />
          <Detail label="Webhook URL" value={paystack?.webhookUrl} mono wrap />
          <Detail label="Missing variables" value={paystack?.missingVariables?.join(', ')} wrap />
        </ServiceCard>

        <ServiceCard title="Cloudinary" status={cloudinary?.status}>
          <Detail label="Cloud" value={cloudinary?.cloud} />
          <Detail label="Folder" value={cloudinary?.folder} mono />
        </ServiceCard>

        <ServiceCard title="LiveKit" status={livekit?.status}>
          <Detail label="URL" value={livekit?.url} mono />
        </ServiceCard>

        <ServiceCard title="NexGuard" status={nexguard?.status}>
          <Detail label="Base URL" value={nexguard?.baseUrl} mono />
          <Detail label="Allowed" value={nexguard?.allowed} />
          <Detail label="Blocked" value={nexguard?.blocked} />
        </ServiceCard>

        <ServiceCard title="HDM Bridge" status={hdmBridge?.status}>
          <Detail label="From Email" value={hdmBridge?.fromEmail} mono />
          <Detail label="SMS Sender" value={hdmBridge?.smsSender} mono />
          <Detail label="Settings" value={hdmBridge?.settingsStatus} />
          <Detail label="App Email" value={hdmBridge?.emailEnabled == null ? 'Unknown' : hdmBridge.emailEnabled ? 'On' : 'Off'} />
          <Detail label="App SMS" value={hdmBridge?.smsEnabled == null ? 'Unknown' : hdmBridge.smsEnabled ? 'On' : 'Off'} />
        </ServiceCard>

        <ServiceCard title="Maintenance" status="up">
          <Detail label="Web" value={maintenance?.web} />
          <Detail label="Staff" value={maintenance?.staff} />
          <Detail label="Trainee" value={maintenance?.trainee} />
          <Detail label="Message" value={maintenance?.message} />
        </ServiceCard>

        <ServiceCard title="Content Stats" status="up">
          <Detail label="Users" value={counts?.users} />
          <Detail label="Trainees" value={counts?.trainees} />
          <Detail label="Courses" value={counts?.courses} />
          <Detail label="Enrollments" value={counts?.enrollments} />
          <Detail label="Payments" value={counts?.payments} />
          <Detail label="Certificates" value={counts?.certificates} />
        </ServiceCard>

        <ServiceCard title="Socket.io" status={socket?.status || 'unknown'}>
          <Detail label="Adapter" value={socket?.adapter} />
          <Detail label="Connected Clients" value={socket?.clients} />
        </ServiceCard>

        <ServiceCard title="CORS" status={cors?.status || 'unknown'}>
          <Detail label="Allowed Origins" value={cors?.origins?.join(', ')} wrap />
        </ServiceCard>
      </div>

      <p className="text-center text-xs text-text-muted">
        Server timestamp: {new Date(data.timestamp).toLocaleString()}
      </p>
    </div>
  );
}