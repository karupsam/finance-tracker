import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Upload, Trash2, ArrowUpRight, ArrowDownRight, Building2, Wallet, RefreshCw, History } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Cashflow = () => {
    const [activeTab, setActiveTab] = useState('transactions');
    const [accounts, setAccounts] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [summary, setSummary] = useState([]);
    const [newAccount, setNewAccount] = useState({ name: '', type: 'Checking' });
    const [manualTx, setManualTx] = useState({
        date: new Date().toISOString().split('T')[0],
        description: '',
        amount: '',
        type: 'expense',
        category: ''
    });
    const [uploadFile, setUploadFile] = useState(null);
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [balanceHistory, setBalanceHistory] = useState([]);
    const [selectedHistoryAccount, setSelectedHistoryAccount] = useState(null);
    const [totalHistory, setTotalHistory] = useState([]);
    const [recurringIncome, setRecurringIncome] = useState([]);
    const [newIncome, setNewIncome] = useState({ category: 'Self', amount: '', custom_name: '' });
    const [filterAccountId, setFilterAccountId] = useState('');
    const [filterMonth, setFilterMonth] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [statements, setStatements] = useState([]);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    useEffect(() => {
        fetchAccounts();
        fetchTransactions();
        fetchSummary();
        fetchTotalHistory();
        fetchRecurringIncome();
        fetchStatements();

    }, []);

    const fetchAccounts = async () => {
        try {
            const res = await axios.get('http://localhost:8000/cashflow/accounts');
            setAccounts(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchTransactions = async (accountId = '') => {
        try {
            const params = {};
            if (accountId) params.account_id = accountId;
            const res = await axios.get('http://localhost:8000/cashflow/transactions', { params });
            console.log('Fetched transactions:', res.data.length);
            setTransactions(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchSummary = async () => {
        try {
            const res = await axios.get('http://localhost:8000/cashflow/summary');
            setSummary(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchRecurringIncome = async () => {
        try {
            const res = await axios.get('http://localhost:8000/cashflow/recurring-income');
            setRecurringIncome(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleCreateIncome = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                category: newIncome.category,
                amount: parseFloat(newIncome.amount),
                custom_name: newIncome.category === 'Other' ? newIncome.custom_name : null
            };
            await axios.post('http://localhost:8000/cashflow/recurring-income', payload);
            setNewIncome({ category: 'Self', amount: '', custom_name: '' });
            fetchRecurringIncome();
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteIncome = async (id) => {
        try {
            await axios.delete(`http://localhost:8000/cashflow/recurring-income/${id}`);
            fetchRecurringIncome();
        } catch (err) {
            console.error(err);
        }
    };

    const fetchStatements = async () => {
        try {
            const res = await axios.get('http://localhost:8000/cashflow/statements');
            setStatements(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteStatement = async (id, filename) => {
        if (!window.confirm(`Are you sure you want to delete "${filename}" and all its transactions?`)) return;
        try {
            await axios.delete(`http://localhost:8000/cashflow/statements/${id}`);
            fetchStatements();
            fetchTransactions();
            fetchSummary();
            alert('Statement and its transactions deleted successfully!');
        } catch (err) {
            console.error(err);
            alert('Failed to delete statement');
        }
    };

    // ... existing fetch functions ...

    const handleCreateAccount = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:8000/cashflow/accounts', newAccount);
            setNewAccount({ name: '', type: 'Checking' });
            fetchAccounts();
        } catch (err) {
            console.error(err);
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!uploadFile || !selectedAccountId) return;

        const formData = new FormData();
        formData.append('file', uploadFile);
        formData.append('account_id', selectedAccountId);

        setIsUploading(true);
        try {
            await axios.post('http://localhost:8000/cashflow/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadFile(null);
            setSelectedAccountId('');
            setFilterAccountId(''); // Clear any active filter
            await fetchTransactions(); // Fetch all transactions
            await fetchSummary();
            alert('Statement uploaded and parsed successfully!');
        } catch (err) {
            console.error(err);
            const msg = err.response?.data?.detail || 'Failed to upload statement';
            alert(`Error: ${msg}`);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDeleteTx = async (id) => {
        if (!window.confirm('Are you sure?')) return;
        try {
            await axios.delete(`http://localhost:8000/cashflow/transactions/${id}`);
            fetchTransactions();
            fetchSummary();
        } catch (err) {
            console.error(err);
        }
    };

    const handleManualTxSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:8000/cashflow/transactions', manualTx);
            setManualTx({
                date: new Date().toISOString().split('T')[0],
                description: '',
                amount: '',
                type: 'expense',
                category: ''
            });
            fetchTransactions();
            fetchSummary(); // Refresh chart
            setActiveTab('transactions');
        } catch (err) {
            console.error(err);
        }
    };

    // ... existing handlers ...

    const handleUpdateBalance = async (accountId, newBalance) => {
        try {
            await axios.post(`http://localhost:8000/cashflow/accounts/${accountId}/balance`, {
                balance: parseFloat(newBalance)
            });
            fetchAccounts();
            if (selectedHistoryAccount === accountId) {
                fetchHistory(accountId);
            }
            fetchTotalHistory();
        } catch (err) {
            console.error(err);
            alert('Failed to update balance');
        }
    };

    const fetchHistory = async (accountId) => {
        try {
            const res = await axios.get(`http://localhost:8000/cashflow/accounts/${accountId}/history`);
            setBalanceHistory(res.data.map(h => ({
                ...h,
                date: new Date(h.timestamp).toLocaleDateString() + ' ' + new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            })));
            setSelectedHistoryAccount(accountId);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchTotalHistory = async () => {
        try {
            const res = await axios.get('http://localhost:8000/cashflow/history/total');
            setTotalHistory(res.data.map(h => ({
                ...h,
                date: new Date(h.date).toLocaleDateString() + ' ' + new Date(h.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            })));
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            {/* Loading Overlay */}
            {isUploading && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-xl shadow-2xl text-center">
                        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto mb-4"></div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">Processing Statement</h3>
                        <p className="text-gray-600">Extracting and categorizing transactions...</p>
                        <p className="text-sm text-gray-500 mt-2">This may take a moment</p>
                    </div>
                </div>
            )}

            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Cashflow Management</h2>
                <div className="flex space-x-2">
                    <button
                        onClick={() => setActiveTab('transactions')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'transactions' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        Transactions
                    </button>
                    <button
                        onClick={() => setActiveTab('income')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'income' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        Income
                    </button>
                    <button
                        onClick={() => setActiveTab('chart')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'chart' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        Monthly Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('accounts')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'accounts' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        Accounts & Upload
                    </button>
                    <button
                        onClick={() => setActiveTab('manual')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'manual' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        Manual Entry
                    </button>
                </div>
            </div>

            {activeTab === 'chart' && (
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold mb-6">Monthly Cashflow (Income vs Expenses)</h3>
                    <div className="h-96">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={summary}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                />
                                <Legend />
                                <Bar dataKey="income" name="Income" fill="#10B981" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="expense" name="Expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {activeTab === 'transactions' && (
                <div className="space-y-4">
                    {/* Filters and Search */}
                    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Account</label>
                                <select
                                    value={filterAccountId}
                                    onChange={(e) => {
                                        setFilterAccountId(e.target.value);
                                        fetchTransactions(e.target.value);
                                    }}
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="">All Accounts</option>
                                    {accounts.map((acc) => (
                                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Month</label>
                                <select
                                    value={filterMonth}
                                    onChange={(e) => setFilterMonth(e.target.value)}
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="">All Months</option>
                                    {[...new Set(transactions.map(tx => tx.date.substring(0, 7)))]
                                        .sort().reverse()
                                        .map((month) => {
                                            const [year, m] = month.split('-');
                                            const dateObj = new Date(year, m - 1);
                                            return (
                                                <option key={month} value={month}>
                                                    {dateObj.toLocaleString('default', { month: 'long', year: 'numeric' })}
                                                </option>
                                            );
                                        })}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Search Transactions</label>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search by description..."
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Transactions Table */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                                        onClick={() => handleSort('date')}
                                    >
                                        Date {sortConfig.key === 'date' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                                    <th
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                                        onClick={() => handleSort('category')}
                                    >
                                        Category {sortConfig.key === 'category' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                    </th>
                                    <th
                                        className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                                        onClick={() => handleSort('amount')}
                                    >
                                        Amount {sortConfig.key === 'amount' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {transactions
                                    .filter(tx => {
                                        const matchesSearch = tx.description.toLowerCase().includes(searchQuery.toLowerCase());
                                        const matchesMonth = filterMonth ? tx.date.startsWith(filterMonth) : true;
                                        return matchesSearch && matchesMonth;
                                    })
                                    .sort((a, b) => {
                                        if (!sortConfig.key) return 0;
                                        let aValue = a[sortConfig.key];
                                        let bValue = b[sortConfig.key];

                                        if (aValue === null || aValue === undefined) aValue = '';
                                        if (bValue === null || bValue === undefined) bValue = '';

                                        if (typeof aValue === 'string') {
                                            aValue = aValue.toLowerCase();
                                            bValue = bValue.toLowerCase();
                                        }

                                        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
                                        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
                                        return 0;
                                    })
                                    .map((tx) => (
                                        <tr key={tx.id}>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{tx.date}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {tx.account_name || 'Manual'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-900">{tx.description}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                                    {tx.category || 'Uncategorized'}
                                                </span>
                                            </td>
                                            <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${tx.amount >= 0 ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                {tx.amount >= 0 ? '+' : ''}{tx.amount.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <button onClick={() => handleDeleteTx(tx.id)} className="text-red-600 hover:text-red-900">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'income' && (
                <div className="space-y-6">
                    {/* Add Recurring Income */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-semibold mb-4">Add Monthly Income</h3>
                        <form onSubmit={handleCreateIncome} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                <select
                                    value={newIncome.category}
                                    onChange={(e) => setNewIncome({ ...newIncome, category: e.target.value })}
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="Self">Self</option>
                                    <option value="Partner">Partner</option>
                                    <option value="Investment Rent">Investment Rent</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            {newIncome.category === 'Other' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Custom Name</label>
                                    <input
                                        type="text"
                                        value={newIncome.custom_name}
                                        onChange={(e) => setNewIncome({ ...newIncome, custom_name: e.target.value })}
                                        className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                        placeholder="e.g., Freelance"
                                        required
                                    />
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Amount</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={newIncome.amount}
                                    onChange={(e) => setNewIncome({ ...newIncome, amount: e.target.value })}
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                    placeholder="0.00"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                className="mt-6 flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                            >
                                <Plus className="w-5 h-5 mr-1" />
                                Add
                            </button>
                        </form>
                    </div>

                    {/* Recurring Income List */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold mb-4">Monthly Income Sources</h3>
                            <div className="space-y-3">
                                {recurringIncome.map((income) => (
                                    <div key={income.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                                        <div>
                                            <p className="font-medium text-gray-900">
                                                {income.category === 'Other' && income.custom_name ? income.custom_name : income.category}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                Last updated: {new Date(income.last_updated).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <div className="flex items-center space-x-4">
                                            <span className="text-lg font-bold text-green-600">
                                                ${income.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </span>
                                            <button
                                                onClick={() => handleDeleteIncome(income.id)}
                                                className="text-red-600 hover:text-red-900"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {recurringIncome.length === 0 && (
                                    <p className="text-gray-500 text-center py-8">No recurring income sources yet. Add one above!</p>
                                )}
                            </div>
                            {recurringIncome.length > 0 && (
                                <div className="mt-6 pt-6 border-t border-gray-200">
                                    <div className="flex justify-between items-center">
                                        <span className="text-lg font-semibold text-gray-900">Total Monthly Income</span>
                                        <span className="text-2xl font-bold text-green-600">
                                            ${recurringIncome.reduce((sum, inc) => sum + inc.amount, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'accounts' && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Create Account */}
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <h3 className="text-lg font-semibold mb-4 flex items-center">
                                <Building2 className="w-5 h-5 mr-2 text-indigo-600" />
                                Add Bank Account
                            </h3>
                            <form onSubmit={handleCreateAccount} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                                    <input
                                        type="text"
                                        value={newAccount.name}
                                        onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })}
                                        className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                        placeholder="e.g. Chase Checking"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                                    <select
                                        value={newAccount.type}
                                        onChange={(e) => setNewAccount({ ...newAccount, type: e.target.value })}
                                        className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="Checking">Checking</option>
                                        <option value="Savings">Savings</option>
                                        <option value="Credit Card">Credit Card</option>
                                        <option value="Investment">Investment</option>
                                    </select>
                                </div>
                                <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
                                    Create Account
                                </button>
                            </form>
                        </div>

                        {/* Upload Statement */}
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <h3 className="text-lg font-semibold mb-4 flex items-center">
                                <Upload className="w-5 h-5 mr-2 text-indigo-600" />
                                Upload Statement
                            </h3>
                            <form onSubmit={handleUpload} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Select Account</label>
                                    <select
                                        value={selectedAccountId}
                                        onChange={(e) => setSelectedAccountId(e.target.value)}
                                        className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                        required
                                    >
                                        <option value="">Select an account...</option>
                                        {accounts.map((acc) => (
                                            <option key={acc.id} value={acc.id}>{acc.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Statement PDF</label>
                                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-indigo-500 transition-colors">
                                        <div className="space-y-1 text-center">
                                            <Upload className="mx-auto h-12 w-12 text-gray-400" />
                                            <div className="flex text-sm text-gray-600">
                                                <label className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none">
                                                    <span>Upload a file</span>
                                                    <input
                                                        type="file"
                                                        className="sr-only"
                                                        accept=".pdf"
                                                        onChange={(e) => setUploadFile(e.target.files[0])}
                                                    />
                                                </label>
                                                <p className="pl-1">or drag and drop</p>
                                            </div>
                                            <p className="text-xs text-gray-500">PDF up to 10MB</p>
                                            {uploadFile && <p className="text-sm text-indigo-600 font-medium">{uploadFile.name}</p>}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="submit"
                                    disabled={!uploadFile || !selectedAccountId}
                                    className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Process Statement
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Account Balances & History */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-semibold mb-4">Total Net Worth</h3>
                        <div className="h-64 mb-8">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={totalHistory}>
                                    <defs>
                                        <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} domain={['auto', 'auto']} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                    />
                                    <Area type="monotone" dataKey="balance" stroke="#4F46E5" fillOpacity={1} fill="url(#colorBalance)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        <h3 className="text-lg font-semibold mb-4">Account Balances</h3>
                        <div className="space-y-4">
                            {accounts.map((acc) => (
                                <div key={acc.id} className="flex flex-col md:flex-row justify-between items-center p-4 bg-gray-50 rounded-lg space-y-4 md:space-y-0">
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between mr-4">
                                            <div>
                                                <p className="font-medium text-gray-900">{acc.name}</p>
                                                <p className="text-xs text-gray-500">{acc.type}</p>
                                            </div>
                                            <p className="text-lg font-bold text-gray-900">
                                                ${(acc.current_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </p>
                                        </div>
                                        {acc.last_updated && (
                                            <p className="text-xs text-gray-400 mt-1">
                                                Updated: {new Date(acc.last_updated).toLocaleString()}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center space-x-4">
                                        <div className="flex items-center space-x-2">
                                            <span className="text-gray-500 text-sm">Edit:</span>
                                            <input
                                                key={acc.current_balance}
                                                type="number"
                                                step="0.01"
                                                defaultValue={acc.current_balance || 0}
                                                onBlur={(e) => {
                                                    if (parseFloat(e.target.value) !== acc.current_balance) {
                                                        handleUpdateBalance(acc.id, e.target.value);
                                                    }
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.target.blur();
                                                    }
                                                }}
                                                className="w-32 rounded-lg border-gray-300 border p-1 text-right focus:ring-2 focus:ring-indigo-500"
                                            />
                                        </div>
                                        <button
                                            onClick={() => fetchHistory(acc.id)}
                                            className={`p-2 rounded-lg transition-colors ${selectedHistoryAccount === acc.id ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400 hover:text-indigo-600 hover:bg-gray-100'}`}
                                            title="View History"
                                        >
                                            <History className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {accounts.length === 0 && <p className="text-sm text-gray-500 italic">No accounts added yet.</p>}
                        </div>

                        {selectedHistoryAccount && balanceHistory.length > 0 && (
                            <div className="mt-8 border-t pt-6">
                                <h4 className="text-md font-medium text-gray-900 mb-4">Balance History</h4>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={balanceHistory}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} domain={['auto', 'auto']} />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                            />
                                            <Line type="monotone" dataKey="balance" stroke="#4F46E5" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Uploaded Statements History */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold mb-4 flex items-center">
                                <History className="w-5 h-5 mr-2 text-indigo-600" />
                                Uploaded Statements
                            </h3>
                            {statements.length === 0 ? (
                                <p className="text-gray-500 text-center py-8">No statements uploaded yet</p>
                            ) : (
                                <div className="space-y-2">
                                    {statements.map((stmt) => (
                                        <div key={stmt.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                            <div>
                                                <p className="font-medium text-gray-900">{stmt.filename}</p>
                                                <p className="text-sm text-gray-500">
                                                    Uploaded: {new Date(stmt.upload_date).toLocaleDateString()}
                                                    {stmt.account_id && ` • Account ID: ${stmt.account_id}`}
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteStatement(stmt.id, stmt.filename)}
                                                className="text-red-600 hover:text-red-900 p-2 rounded-lg hover:bg-red-50 transition-colors"
                                                title="Delete statement and all its transactions"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'manual' && (
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 max-w-2xl mx-auto">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <Wallet className="w-5 h-5 mr-2 text-indigo-600" />
                        Manual Transaction Entry
                    </h3>
                    <form onSubmit={handleManualTxSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                                <input
                                    type="date"
                                    value={manualTx.date}
                                    onChange={(e) => setManualTx({ ...manualTx, date: e.target.value })}
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                                <select
                                    value={manualTx.type}
                                    onChange={(e) => setManualTx({ ...manualTx, type: e.target.value })}
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="income">Income (Cash In)</option>
                                    <option value="expense">Expense (Cash Out)</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <input
                                type="text"
                                value={manualTx.description}
                                onChange={(e) => setManualTx({ ...manualTx, description: e.target.value })}
                                className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                placeholder="e.g. Salary, Rent, Groceries"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={manualTx.amount}
                                    onChange={(e) => setManualTx({ ...manualTx, amount: e.target.value })}
                                    className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                    placeholder="0.00"
                                    required
                                />
                            </div>
                            {manualTx.type === 'income' ? (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
                                    <select
                                        value={manualTx.category}
                                        onChange={(e) => setManualTx({ ...manualTx, category: e.target.value })}
                                        className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="">Select Source...</option>
                                        <option value="Self">Self</option>
                                        <option value="Partner">Partner</option>
                                        <option value="Properties">Properties</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                    <input
                                        type="text"
                                        value={manualTx.category}
                                        onChange={(e) => setManualTx({ ...manualTx, category: e.target.value })}
                                        className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                                        placeholder="Optional"
                                    />
                                </div>
                            )}
                        </div>
                        <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
                            Add Transaction
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default Cashflow;
