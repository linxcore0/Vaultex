import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Hexagon, LogOut, Key, Server, Lock, Menu, X } from 'lucide-react';
import { getToken, removeToken } from '../lib/api.js';

export default function Layout() {
  const token = getToken();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    removeToken();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-200 font-sans selection:bg-emerald-500/30 flex flex-col">
      <header className="sticky top-0 z-50 border-b border-white/5 bg-neutral-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2 group z-50">
            <div className="w-8 h-8 rounded bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] group-hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] transition-shadow">
              <Hexagon size={20} className="fill-emerald-950/20" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">Vaultex</span>
          </Link>
          
          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link to="/pricing" className="text-neutral-400 hover:text-white transition-colors">Pricing</Link>
            {token ? (
              <>
                <Link to="/dashboard" className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors">
                  <Key size={16} />
                  Dashboard
                </Link>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold transition-colors">
                Sign In
              </Link>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden z-50 text-neutral-400 hover:text-white"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 w-full bg-neutral-950 border-b border-white/5 py-4 px-6 flex flex-col gap-4 shadow-xl">
            <Link to="/pricing" onClick={closeMenu} className="block text-neutral-400 hover:text-white font-medium">Pricing</Link>
            {token ? (
              <>
                <Link to="/dashboard" onClick={closeMenu} className="flex items-center gap-2 text-neutral-400 hover:text-white font-medium">
                  <Key size={16} />
                  Dashboard
                </Link>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-neutral-400 hover:text-white font-medium w-full text-left"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" onClick={closeMenu} className="inline-block px-4 py-2 text-center rounded-md bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold transition-colors">
                Sign In
              </Link>
            )}
          </div>
        )}
      </header>
      
      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/5 bg-neutral-950 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            PQC-Ready API Network
          </div>
          <div>
            &copy; {new Date().getFullYear()} Vaultex Infrastructure. All rights reserved.
          </div>
          <div>
            <Link to="/admin" className="hover:text-emerald-400 transition-colors cursor-pointer group flex items-center gap-1">
              system administration
              <Lock size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
