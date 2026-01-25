import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Wallet, Building2, CreditCard, TrendingUp, Layers } from 'lucide-react';
import ChatWidget from './ChatWidget';

const Layout = ({ children }) => {
    const location = useLocation();

    const navItems = [
        { path: '/', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/income', label: 'Income', icon: Wallet },
        { path: '/banks', label: 'Banks', icon: Building2 },
        { path: '/loans', label: 'Loans', icon: CreditCard },
        { path: '/stacks', label: 'Stacks', icon: TrendingUp },
    ];

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r border-gray-200">
                <div className="p-6">
                    <h1 className="text-2xl font-bold text-indigo-600">FinanceTracker</h1>
                </div>
                <nav className="mt-6">
                    <Link to="/" className={`flex items-center px-6 py-3 text-sm font-medium transition-colors ${location.pathname === '/' ? 'text-indigo-600 bg-indigo-50 border-r-2 border-indigo-600' : 'text-gray-600 hover:text-indigo-600 hover:bg-gray-50'}`}>
                        <LayoutDashboard className="w-5 h-5 mr-3" />
                        Dashboard
                    </Link>
                    <Link to="/cashflow" className={`flex items-center px-6 py-3 text-sm font-medium transition-colors ${location.pathname === '/cashflow' ? 'text-indigo-600 bg-indigo-50 border-r-2 border-indigo-600' : 'text-gray-600 hover:text-indigo-600 hover:bg-gray-50'}`}>
                        <Wallet className="w-5 h-5 mr-3" />
                        Cashflow
                    </Link>
                    <Link to="/loans" className={`flex items-center px-6 py-3 text-sm font-medium transition-colors ${location.pathname === '/loans' ? 'text-indigo-600 bg-indigo-50 border-r-2 border-indigo-600' : 'text-gray-600 hover:text-indigo-600 hover:bg-gray-50'}`}>
                        <CreditCard className="w-5 h-5 mr-3" />
                        Loans
                    </Link>
                    <Link to="/stacks" className={`flex items-center px-6 py-3 text-sm font-medium transition-colors ${location.pathname === '/stacks' ? 'text-indigo-600 bg-indigo-50 border-r-2 border-indigo-600' : 'text-gray-600 hover:text-indigo-600 hover:bg-gray-50'}`}>
                        <Layers className="w-5 h-5 mr-3" />
                        Stacks
                    </Link>
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <div className="p-8">
                    {children}
                </div>
            </div>

            <ChatWidget />
        </div>
    );
};

export default Layout;
