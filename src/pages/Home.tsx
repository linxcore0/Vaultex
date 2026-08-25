import { Link } from 'react-router-dom';
import { ShieldCheck, Cpu, Zap, Activity, Code2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchApi } from '../lib/api.js';

export default function Home() {
  const [status, setStatus] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    fetchApi('/pqc/status').then(setStatus).catch(() => {});
    fetchApi('/pricing').then(setPlans).catch(() => {});
  }, []);

  return (
    <div className="flex flex-col items-center justify-center pt-24 pb-20 px-6 overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-neutral-950 to-neutral-950"></div>
      
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-xs font-medium mb-8">
        <Activity size={14} />
        {status ? `Status: ${status.status} | ${status.algorithms_supported[0]}` : 'Checking PQC Status...'}
      </div>

      <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-center max-w-4xl text-white mb-6">
        Post-Quantum Ready <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-600">
          AI API Infrastructure
        </span>
      </h1>
      
      <p className="text-lg md:text-xl text-neutral-400 text-center max-w-2xl mb-10 leading-relaxed">
        Enterprise-grade key management for foundation models. 
        Secure, scalable, and built to withstand tomorrow's cryptographic threats.
      </p>

      <div className="flex items-center gap-4">
        <Link to="/login" className="px-6 py-3 rounded-md bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold text-lg transition-colors shadow-[0_0_20px_rgba(16,185,129,0.2)]">
          Start Building
        </Link>
        <Link to="/pricing" className="px-6 py-3 rounded-md border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-lg transition-colors">
          View Pricing
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full mt-32">
        <div className="p-6 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col items-start">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4">
            <ShieldCheck size={24} />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Quantum-Resistant</h3>
          <p className="text-neutral-400 text-sm leading-relaxed">
            All API keys are generated using high-entropy pools and hashed using SHA-256, preparing for upcoming PQC mandates.
          </p>
        </div>
        
        <div className="p-6 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col items-start">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4">
            <Cpu size={24} />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Multi-Model Unified</h3>
          <p className="text-neutral-400 text-sm leading-relaxed">
            Manage keys for text, image, embeddings, and real-time voice through a single, unified developer console.
          </p>
        </div>
        
        <div className="p-6 rounded-2xl border border-white/5 bg-white/[0.02] flex flex-col items-start">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center mb-4">
            <Zap size={24} />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Ultra Low Latency</h3>
          <p className="text-neutral-400 text-sm leading-relaxed">
            Our edge-optimized key resolution ensures zero measurable overhead on your API requests.
          </p>
        </div>
      </div>

      {plans.length > 0 && (
        <div className="w-full max-w-5xl mt-32">
          <div className="flex items-center justify-center gap-3 mb-12">
            <Code2 size={28} className="text-emerald-400" />
            <h2 className="text-3xl font-bold text-white text-center">Available API Integrations</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map(plan => (
              <div key={plan.type_id} className="p-5 rounded-xl border border-white/5 bg-neutral-900/40 hover:bg-neutral-900/80 transition-colors flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                  <span className="text-emerald-400 text-sm font-medium border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 rounded">
                    ${plan.price}/{plan.unit}
                  </span>
                </div>
                <p className="text-neutral-400 text-sm mb-4">{plan.description}</p>
                <div className="mt-auto">
                  <code className="text-xs text-neutral-500 font-mono">
                    sk-pqc-{plan.type_id}-...
                  </code>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
