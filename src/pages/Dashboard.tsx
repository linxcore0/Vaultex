import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { fetchApi } from '../lib/api.js';
import { Key, Plus, Trash2, CheckCircle2, ShieldAlert, Copy, ChevronDown, Activity, Clock, AlertTriangle } from 'lucide-react';
import { formatCurrency } from '../lib/currency.js';

export default function Dashboard() {
  const [keys, setKeys] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  
  const [showCreate, setShowCreate] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyType, setNewKeyType] = useState('');
  
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  const suspiciousLogs = logs.filter(log => log.status === 401 || log.status === 403 || log.status === 429);
  const hasSuspiciousActivity = suspiciousLogs.length >= 3;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const nameParam = params.get('name');
    const typeIdParam = params.get('type_id');

    if (sessionId && nameParam && typeIdParam) {
      setVerifyingPayment(true);
      fetchApi('/keys', {
        method: 'POST',
        body: JSON.stringify({ name: nameParam, type_id: typeIdParam, session_id: sessionId })
      }).then(res => {
        if (res.full_key) {
          setCreatedKey(res.full_key);
          setKeys(prev => [res, ...prev]);
          // Clean up URL
          window.history.replaceState({}, '', '/dashboard');
        }
      }).catch(err => {
        console.error(err);
      }).finally(() => {
        setVerifyingPayment(false);
      });
    }

    Promise.all([
      fetchApi('/auth/me'),
      fetchApi('/keys'),
      fetchApi('/pricing'),
      fetchApi('/logs')
    ]).then(([userData, keysData, plansData, logsData]) => {
      setUser(userData);
      setKeys(keysData);
      setPlans(plansData);
      setLogs(logsData);
      if (plansData.length > 0) setNewKeyType(plansData[0].type_id);
    }).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetchApi('/keys', {
        method: 'POST',
        body: JSON.stringify({ name: newKeyName, type_id: newKeyType }),
      });
      
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
        return;
      }

      setCreatedKey(res.full_key);
      setKeys(prev => [res, ...prev]);
      setShowCreate(false);
      setNewKeyName('');
      
      // Refresh logs
      fetchApi('/logs').then(setLogs).catch(() => {});
    } catch (err) {
      console.error(err);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this key?')) return;
    try {
      await fetchApi(`/keys/${id}`, { method: 'DELETE' });
      setKeys(prev => prev.filter(k => k.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || verifyingPayment) return <div className="p-12 text-center text-neutral-500 flex justify-center items-center flex-col gap-4"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>{verifyingPayment && <span>Verifying Payment...</span>}</div>;

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">My API Keys</h1>
          <p className="text-neutral-400">Manage and provision post-quantum ready API keys for your applications.</p>
        </div>
        <button 
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold rounded-lg flex items-center gap-2 transition-colors self-start"
        >
          <Plus size={18} />
          Create New Key
        </button>
      </div>

      {hasSuspiciousActivity && (
        <div className="mb-8 p-6 rounded-xl border border-red-500/30 bg-red-500/10 flex items-start gap-4">
          <div className="mt-1 text-red-400">
            <AlertTriangle size={24} />
          </div>
          <div className="flex-1">
            <h3 className="text-red-400 font-semibold text-lg mb-1">Suspicious Activity Detected</h3>
            <p className="text-red-400/80 text-sm">
              We detected {suspiciousLogs.length} failed authentication attempts across your API keys recently. Please review your access logs and rotate any potentially compromised keys immediately.
            </p>
          </div>
        </div>
      )}

      {createdKey && (
        <div className="mb-8 p-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
          <div className="flex items-start gap-4">
            <div className="mt-1 text-emerald-400">
              <CheckCircle2 size={24} />
            </div>
            <div className="flex-1">
              <h3 className="text-emerald-400 font-semibold text-lg mb-1">Key Generated Successfully</h3>
              <p className="text-neutral-300 text-sm mb-4">
                Please copy this key and store it securely. For security reasons, we will never show this full key again.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 block p-3 rounded-md bg-neutral-950 border border-emerald-500/20 text-emerald-400 font-mono text-sm break-all">
                  {createdKey}
                </code>
                <button 
                  onClick={() => navigator.clipboard.writeText(createdKey)}
                  className="p-3 rounded-md bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-300 transition-colors"
                  title="Copy to clipboard"
                >
                  <Copy size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="mb-8 p-6 rounded-xl border border-white/10 bg-neutral-900/50">
          <h3 className="text-xl font-semibold text-white mb-4">Create API Key</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1">Key Name</label>
                <input 
                  type="text" 
                  value={newKeyName}
                  onChange={e => setNewKeyName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 text-white"
                  placeholder="e.g. Production Web App"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1">Key Type / Plan</label>
                <div className="relative">
                  <select 
                    value={newKeyType}
                    onChange={e => setNewKeyType(e.target.value)}
                    className="w-full pl-4 pr-10 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-emerald-500 text-white appearance-none"
                    required
                  >
                    {plans.map(p => (
                      <option key={p.type_id} value={p.type_id}>{p.name} - {formatCurrency(p.price, user?.currency || 'USD')}/{p.unit}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-3.5 text-neutral-500 pointer-events-none" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button 
                type="submit" 
                className="px-6 py-2.5 rounded-lg bg-white text-neutral-950 font-semibold hover:bg-neutral-200 transition-colors"
              >
                Generate Key
              </button>
              <button 
                type="button" 
                onClick={() => setShowCreate(false)}
                className="px-6 py-2.5 rounded-lg border border-neutral-700 text-neutral-300 hover:bg-neutral-800 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-xl border border-white/5 bg-neutral-900/20 overflow-x-auto">
        <table className="w-full text-left min-w-[800px]">
          <thead>
            <tr className="border-b border-white/5 bg-neutral-900/50">
              <th className="px-6 py-4 text-sm font-medium text-neutral-400">Name</th>
              <th className="px-6 py-4 text-sm font-medium text-neutral-400">Key Prefix</th>
              <th className="px-6 py-4 text-sm font-medium text-neutral-400">Service Plan</th>
              <th className="px-6 py-4 text-sm font-medium text-neutral-400">Created</th>
              <th className="px-6 py-4 text-sm font-medium text-neutral-400 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {keys.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                  <Key size={32} className="mx-auto mb-3 opacity-20" />
                  No API keys found. Create one to get started.
                </td>
              </tr>
            ) : (
              keys.map(key => (
                <tr key={key.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-white">{key.name || key.typeName}</div>
                    <div className="flex items-center gap-1 mt-1">
                      <ShieldAlert size={12} className={key.pqc ? "text-emerald-500" : "text-neutral-500"} />
                      <span className="text-xs text-neutral-500">{key.pqcAlgorithm}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <code className="px-2 py-1 rounded bg-neutral-950 border border-neutral-800 text-neutral-300 font-mono text-sm">
                      {key.keyPrefix}
                    </code>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      {key.typeName}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-400">
                    {new Date(key.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleRevoke(key.id)}
                      className="p-2 rounded text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Revoke Key"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-12">
        <div className="flex items-center gap-2 mb-6">
          <Activity className="text-emerald-500" size={24} />
          <h2 className="text-2xl font-bold text-white">Recent Access Logs</h2>
        </div>
        <div className="rounded-xl border border-white/5 bg-neutral-900/20 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="border-b border-white/5 bg-neutral-900/50">
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Time</th>
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Key Name</th>
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Endpoint</th>
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">IP Address</th>
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                    <Clock size={32} className="mx-auto mb-3 opacity-20" />
                    No access logs available.
                  </td>
                </tr>
              ) : (
                logs.map(log => (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors text-sm">
                    <td className="px-6 py-4 text-neutral-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-white">
                      {log.keyName}
                    </td>
                    <td className="px-6 py-4 text-neutral-300 font-mono">
                      {log.endpoint}
                    </td>
                    <td className="px-6 py-4 text-neutral-400 font-mono">
                      {log.ipAddress}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        log.status === 200 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
