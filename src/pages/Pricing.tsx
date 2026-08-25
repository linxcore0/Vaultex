import { useState, useEffect } from 'react';
import { fetchApi } from '../lib/api.js';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Pricing() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApi('/pricing').then(setPlans).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-12 text-center text-neutral-500">Loading pricing...</div>;

  return (
    <div className="max-w-7xl mx-auto px-6 py-20">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight">Transparent, usage-based pricing</h1>
        <p className="text-lg text-neutral-400 leading-relaxed">
          Pay only for what you use. All keys include post-quantum cryptographic protections by default at no extra cost.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {plans.map(plan => (
          <div key={plan.type_id} className="p-6 rounded-2xl border border-white/5 bg-neutral-900/50 hover:bg-neutral-900 transition-colors flex flex-col">
            <div className="mb-4">
              <span className="inline-block px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-xs font-semibold mb-3">
                {plan.type_id.toUpperCase()}
              </span>
              <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
              <p className="text-sm text-neutral-400 min-h-[40px]">{plan.description}</p>
            </div>
            
            <div className="mb-6 flex items-baseline gap-1">
              <span className="text-3xl font-bold text-white">${plan.price}</span>
              <span className="text-neutral-500 text-sm">/ {plan.unit}</span>
            </div>

            <div className="mt-auto pt-6 border-t border-white/5 space-y-3">
              <div className="flex items-center gap-2 text-sm text-neutral-300">
                <Check size={16} className="text-emerald-500" /> Pay-as-you-go
              </div>
              <div className="flex items-center gap-2 text-sm text-neutral-300">
                <Check size={16} className="text-emerald-500" /> PQC Hashing
              </div>
              <div className="flex items-center gap-2 text-sm text-neutral-300">
                <Check size={16} className="text-emerald-500" /> Dedicated SLA
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-20 p-8 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Ready to deploy secure AI?</h2>
        <p className="text-neutral-400 mb-8 max-w-2xl mx-auto">
          Join thousands of developers building the next generation of post-quantum ready AI applications.
        </p>
        <Link to="/register" className="inline-block px-8 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold transition-colors shadow-[0_0_20px_rgba(16,185,129,0.2)]">
          Create Free Account
        </Link>
      </div>
    </div>
  );
}
