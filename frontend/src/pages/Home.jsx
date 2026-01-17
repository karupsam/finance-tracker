import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { DollarSign, CreditCard, TrendingUp, Activity, ArrowDownRight, ArrowUpRight } from 'lucide-react';

const Home = () => {
    const [summary, setSummary] = useState({
        total_income: 0,
        total_debt: 0,
        total_investments: 0,
        net_worth: 0,
        recent_transactions: []
    });

    useEffect(() => {
        const fetchSummary = async () => {
            try {
                const response = await axios.get('http://localhost:8000/dashboard/');
                setSummary(response.data);
            } catch (error) {
                console.error('Error fetching dashboard summary:', error);
            }
        };

        fetchSummary();
    }, []);

    const cards = [
        { label: 'Net Worth', value: summary.net_worth, icon: Activity, color: 'text-indigo-600', bg: 'bg-indigo-50' },
        { label: 'Total Cash', value: summary.total_cash || 0, icon: CreditCard, color: 'text-emerald-600', bg: 'bg-emerald-50' },
        { label: 'Monthly Income', value: summary.total_monthly_income || 0, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50' },
        //  { label: 'Total Income', value: summary.total_income, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50' },
        { label: 'Investments', value: summary.total_investments, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
        { label: 'Inv. Returns', value: summary.total_investment_returns || 0, icon: TrendingUp, color: summary.total_investment_returns >= 0 ? 'text-green-600' : 'text-red-600', bg: summary.total_investment_returns >= 0 ? 'bg-green-50' : 'bg-red-50' },
    ];

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">Financial Overview</h2>
                <p className="text-gray-500">Welcome back! Here's your financial summary.</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {cards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div key={card.label} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between mb-4">
                                <div className={`p-3 rounded-lg ${card.bg}`}>
                                    <Icon className={`w-6 h-6 ${card.color}`} />
                                </div>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">{card.label}</p>
                                <h3 className="text-2xl font-bold text-gray-900">
                                    ${card.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </h3>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Expenses by Category Section */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold mb-6">Expenses by Category</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Pie Chart */}
                    <div className="h-80">
                        {summary.expenses_by_category && summary.expenses_by_category.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={summary.expenses_by_category}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={({ category, percent }) => `${category}: ${(percent * 100).toFixed(1)}%`}
                                        outerRadius={120}
                                        fill="#8884d8"
                                        dataKey="total"
                                    >
                                        {summary.expenses_by_category.map((entry, index) => {
                                            const COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16'];
                                            return <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />;
                                        })}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                        formatter={(value) => `$${value.toFixed(2)}`}
                                    />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-gray-500">No expense data available</p>
                            </div>
                        )}
                    </div>

                    {/* Category Table */}
                    <div className="overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">% of Total</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {summary.expenses_by_category && summary.expenses_by_category.length > 0 ? (
                                        summary.expenses_by_category.map((category, index) => {
                                            const totalExpenses = summary.expenses_by_category.reduce((acc, curr) => acc + curr.total, 0);
                                            const percentage = ((category.total / totalExpenses) * 100).toFixed(1);
                                            const COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16'];
                                            const color = COLORS[index % COLORS.length];

                                            return (
                                                <tr key={category.category}>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center">
                                                            <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: color }}></div>
                                                            <div className="text-sm font-medium text-gray-900">{category.category}</div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-500">
                                                        ${category.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-500">
                                                        {percentage}%
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan="3" className="px-6 py-4 text-center text-sm text-gray-500">No data available</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Transactions & Top Expenses Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Transactions */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
                    <div className="space-y-4">
                        {summary.recent_transactions?.map((tx) => (
                            <div key={tx.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div className="flex items-center">
                                    <div className={`p-2 rounded-full ${tx.amount >= 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                        {tx.amount >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                                    </div>
                                    <div className="ml-3">
                                        <p className="text-sm font-medium text-gray-900">{tx.description}</p>
                                        <p className="text-xs text-gray-500">{tx.date}</p>
                                    </div>
                                </div>
                                <span className={`text-sm font-semibold ${tx.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {tx.amount >= 0 ? '+' : ''}{tx.amount.toFixed(2)}
                                </span>
                            </div>
                        ))}
                        {(!summary.recent_transactions || summary.recent_transactions.length === 0) && (
                            <p className="text-sm text-gray-500 text-center py-4">No recent transactions</p>
                        )}
                    </div>
                </div>

                {/* Top 10 Expenses */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Top 10 Expenses</h3>
                    <div className="space-y-4">
                        {summary.top_expenses?.map((tx) => (
                            <div key={tx.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div className="flex items-center">
                                    <div className="p-2 rounded-full bg-red-100 text-red-600">
                                        <ArrowDownRight className="w-4 h-4" />
                                    </div>
                                    <div className="ml-3">
                                        <p className="text-sm font-medium text-gray-900">{tx.description}</p>
                                        <p className="text-xs text-gray-500">{tx.date}</p>
                                    </div>
                                </div>
                                <span className="text-sm font-semibold text-red-600">
                                    {tx.amount.toFixed(2)}
                                </span>
                            </div>
                        ))}
                        {(!summary.top_expenses || summary.top_expenses.length === 0) && (
                            <p className="text-sm text-gray-500 text-center py-4">No significant expenses yet</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;
