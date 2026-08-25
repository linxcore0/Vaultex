import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { fetchApi } from '../lib/api.js';
import { Lock, Save, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function Admin() {
  const [passcode, setPasscode] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [plans, setPlans] = useState<any[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<any>({ providerApiKey: '', webhookSecret: '' });

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await fetchApi('/admin/auth', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      setUnlocked(true);
      loadAdminData(passcode);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAdminData = async (code: string) => {
    try {
      const [plansData, paymentData] = await Promise.all([
        fetchApi(`/admin/pricing?passcode=${code}`),
        fetchApi(`/admin/payment?passcode=${code}`)
      ]);
      setPlans(plansData);
      setPaymentConfig({
        providerApiKey: paymentData?.providerApiKey || '',
        webhookSecret: paymentData?.webhookSecret || ''
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handlePlanChange = (typeId: string, field: string, value: string) => {
    setPlans(prev => prev.map(p => {
      if (p.type_id === typeId) {
        return { ...p, [field]: field === 'price' ? parseFloat(value) || 0 : value };
      }
      return p;
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const formattedPlans = plans.map(p => ({
        type_id: p.type_id,
        price: p.price,
        provider_api_key: p.providerApiKey // schema uses provider_api_key
      }));
      
      await fetchApi(`/admin/pricing?passcode=${passcode}`, {
        method: 'PUT',
        body: JSON.stringify(formattedPlans),
      });

      await fetchApi(`/admin/payment?passcode=${passcode}`, {
        method: 'PUT',
        body: JSON.stringify({ 
          provider_api_key: paymentConfig.providerApiKey, 
          webhook_secret: paymentConfig.webhookSecret 
        }),
      });

      setSuccess('Configuration saved successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="flex flex-col items-center justify-center pt-32 px-6">
        <div className="w-full max-w-sm p-8 rounded-2xl border border-red-500/20 bg-neutral-900/50 backdrop-blur-xl">
          <div className="flex justify-center mb-6 text-red-500">
            <Lock size={32} />
          </div>
          <h2 className="text-xl font-bold text-center text-white mb-6">System Administration</h2>
          {error && <div className="mb-4 p-3 rounded bg-red-500/10 text-red-400 text-sm text-center">{error}</div>}
          <form onSubmit={handleUnlock}>
            <input 
              type="password"
              value={passcode}
              onChange={e => setPasscode(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-950 border border-neutral-800 rounded-lg focus:outline-none focus:border-red-500 text-white text-center font-mono tracking-widest text-lg mb-4"
              placeholder="PASSCODE"
              required
            />
            <button 
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-red-500 hover:bg-red-400 text-white font-bold transition-colors disabled:opacity-50"
            >
              Unlock Terminal
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/5">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Lock className="text-red-500" />
            Admin Control Panel
          </h1>
          <p className="text-neutral-400">Configure global pricing, keys, and payment gateways.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={loading}
          className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <Save size={18} />
          {loading ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>

      {success && <div className="mb-8 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-2"><CheckCircle2 size={18} /> {success}</div>}
      {error && <div className="mb-8 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-2"><AlertTriangle size={18} /> {error}</div>}

      <div className="mb-12">
        <h2 className="text-xl font-bold text-white mb-6">Payment Configuration</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 rounded-2xl border border-white/5 bg-neutral-900/30">
          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-2">Global Payment Provider API Key</label>
            <input 
              type="password"
              value={paymentConfig.providerApiKey}
              onChange={e => setPaymentConfig(prev => ({...prev, providerApiKey: e.target.value}))}
              className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-white font-mono text-sm focus:border-emerald-500"
              placeholder="sk_live_..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-2">Webhook Secret</label>
            <input 
              type="password"
              value={paymentConfig.webhookSecret}
              onChange={e => setPaymentConfig(prev => ({...prev, webhookSecret: e.target.value}))}
              className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-lg text-white font-mono text-sm focus:border-emerald-500"
              placeholder="whsec_..."
            />
          </div>
        </div>
        <p className="text-xs text-neutral-500 mt-3 flex items-center gap-2">
          <AlertTriangle size={14} className="text-amber-500" />
          Note: Payment emails, invoices, and receipts are hard-disabled in this environment.
        </p>
      </div>

      <div>
        <h2 className="text-xl font-bold text-white mb-6">Service Plans & Routing Keys</h2>
        <div className="rounded-xl border border-white/5 overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
            <thead>
              <tr className="bg-neutral-900/50 border-b border-white/5">
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Plan Type</th>
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Price</th>
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Unit</th>
                <th className="px-6 py-4 text-sm font-medium text-neutral-400">Provider API Key (Upstream)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-neutral-900/20">
              {plans.map(plan => (
                <tr key={plan.type_id}>
                  <td className="px-6 py-4">
                    <div className="font-medium text-white">{plan.name}</div>
                    <div className="text-xs text-neutral-500">{plan.type_id}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <span className="text-neutral-500">$</span>
                      <input 
                        type="number" 
                        step="0.00001"
                        value={plan.price}
                        onChange={e => handlePlanChange(plan.type_id, 'price', e.target.value)}
                        className="w-24 px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded text-white text-sm"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-400">{plan.unit}</td>
                  <td className="px-6 py-4">
                    <input 
                      type="password" 
                      value={plan.providerApiKey || ''}
                      onChange={e => handlePlanChange(plan.type_id, 'providerApiKey', e.target.value)}
                      className="w-full max-w-sm px-4 py-1.5 bg-neutral-950 border border-neutral-800 rounded text-white font-mono text-sm placeholder-neutral-700"
                      placeholder="sk_..."
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

