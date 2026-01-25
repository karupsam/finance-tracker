
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, TrendingUp, TrendingDown, RefreshCw, Search, Pencil } from 'lucide-react';

const Stacks = () => {
    const [investments, setInvestments] = useState([]);
    const [formData, setFormData] = useState({
        symbol: '',
        quantity: '',
        purchase_price: '',
        current_price: '',
        currency: 'AUD'
    });
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [exchangeRate, setExchangeRate] = useState(1.5); // Default fallback

    const fetchInvestments = async () => {
        try {
            const response = await axios.get('http://localhost:8000/stacks/');
            setInvestments(response.data);
        } catch (error) {
            console.error('Error fetching investments:', error);
        }
    };

    useEffect(() => {
        fetchInvestments();
        fetchRates();
    }, []);

    const fetchRates = async () => {
        try {
            const res = await axios.get('http://localhost:8000/stacks/rates');
            if (res.data.USDAUD) {
                setExchangeRate(res.data.USDAUD);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSearch = async (query) => {
        setFormData({ ...formData, symbol: query.toUpperCase() });
        if (query.length < 2) {
            setSearchResults([]);
            return;
        }

        setIsSearching(true);
        try {
            const response = await axios.get(`http://localhost:8000/stacks/search?q=${query}`);
            setSearchResults(response.data);
        } catch (error) {
            console.error('Error searching symbols:', error);
        } finally {
            setIsSearching(false);
        }
    };

    const selectSymbol = (result) => {
        setFormData({ ...formData, symbol: result.symbol });
        setSearchResults([]);
    };

    const handleRefreshPrices = async () => {
        setRefreshing(true);
        try {
            await axios.post('http://localhost:8000/stacks/refresh');
            await fetchInvestments();
        } catch (error) {
            console.error('Error refreshing prices:', error);
            alert('Failed to refresh prices');
        } finally {
            setRefreshing(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await axios.delete(`http://localhost:8000/stacks/${id}`);
            fetchInvestments();
        } catch (error) {
            console.error('Error deleting investment:', error);
        }
    };

    const handleEdit = (inv) => {
        setFormData({
            symbol: inv.symbol,
            quantity: inv.quantity,
            purchase_price: inv.purchase_price,
            current_price: inv.current_price || '',
            currency: inv.currency || 'AUD'
        });
        setEditingId(inv.id);
        // Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setFormData({
            symbol: '',
            quantity: '',
            purchase_price: '',
            current_price: '',
            currency: 'AUD'
        });
        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...formData,
                quantity: parseFloat(formData.quantity),
                purchase_price: parseFloat(formData.purchase_price),
                current_price: formData.current_price ? parseFloat(formData.current_price) : null
            };

            if (editingId) {
                // Update existing
                await axios.put(`http://localhost:8000/stacks/${editingId}`, payload);
                setEditingId(null);
            } else {
                // Create new
                await axios.post('http://localhost:8000/stacks/', payload);
            }

            fetchInvestments();
            setFormData({
                symbol: '',
                quantity: '',
                purchase_price: '',
                current_price: '',
                currency: 'AUD'
            });
        } catch (error) {
            console.error('Error saving investment:', error);
            alert('Failed to save investment. Please check your inputs.');
        }
    };

    // ... existing handleDelete ...

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Investment Portfolio</h2>
                <button
                    onClick={handleRefreshPrices}
                    disabled={refreshing}
                    className={`flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors ${refreshing ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                >
                    <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                    {refreshing ? 'Updating Prices...' : 'Refresh Prices'}
                </button>
            </div>

            {/* Input Form */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold mb-4">{editingId ? 'Edit Position' : 'Add Position'}</h3>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-6 gap-4 items-start">
                    <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Symbol</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={formData.symbol}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="w-full rounded-lg border-gray-300 border p-2 pl-8 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                placeholder="Search..."
                                required
                                autoComplete="off"
                            />
                            <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-3" />
                        </div>

                        {/* Search Results Dropdown */}
                        {searchResults.length > 0 && (
                            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                                {searchResults.map((result) => (
                                    <button
                                        key={result.symbol}
                                        type="button"
                                        onClick={() => selectSymbol(result)}
                                        className="w-full text-left px-4 py-2 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none border-b border-gray-100 last:border-0"
                                    >
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-gray-900">{result.symbol}</span>
                                            <span className="text-xs text-gray-500">{result.exchange}</span>
                                        </div>
                                        <p className="text-xs text-gray-600 truncate">{result.shortname || result.longname}</p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                        <input
                            type="number"
                            step="0.0001"
                            value={formData.quantity}
                            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Avg Buy Price</label>
                        <input
                            type="number"
                            step="0.01"
                            value={formData.purchase_price}
                            onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Current Price</label>
                        <input
                            type="number"
                            step="0.01"
                            value={formData.current_price}
                            onChange={(e) => setFormData({ ...formData, current_price: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            placeholder="Auto-fetch"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                        <select
                            value={formData.currency}
                            onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                            className="w-full rounded-lg border-gray-300 border p-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        >
                            <option value="AUD">AUD</option>
                            <option value="USD">USD</option>
                        </select>
                    </div>
                    <div className="mt-6 flex items-center space-x-2">
                        <button
                            type="submit"
                            className="flex-1 flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors h-[42px]"
                        >
                            {editingId ? <Pencil className="w-5 h-5 mr-1" /> : <Plus className="w-5 h-5 mr-1" />}
                            {editingId ? 'Update' : 'Add'}
                        </button>
                        {editingId && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="flex-none px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors h-[42px]"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Symbol</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Price</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Current Price</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Value</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Profit ($)</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Gain/Loss %</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {investments.map((inv) => {
                            const currentPrice = inv.current_price || inv.purchase_price;
                            const totalValue = inv.quantity * currentPrice;
                            const totalCost = inv.quantity * inv.purchase_price;
                            let gainLoss = totalValue - totalCost;

                            // Convert profit to AUD if investment is in USD
                            const displayGainLoss = inv.currency === 'USD' ? gainLoss * exchangeRate : gainLoss;

                            const gainLossPercent = totalCost > 0 ? (gainLoss / totalCost) * 100 : 0;

                            return (
                                <tr key={inv.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                                        {inv.symbol}
                                        <span className="ml-2 text-xs font-normal text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{inv.currency || 'AUD'}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">{inv.quantity}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-500">${inv.purchase_price.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">${currentPrice.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">${totalValue.toFixed(2)}</td>
                                    <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${gainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {displayGainLoss >= 0 ? '+' : ''}{displayGainLoss.toFixed(2)} <span className="text-xs text-gray-400">AUD</span>
                                    </td>
                                    <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${gainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        <div className="flex items-center justify-end">
                                            {gainLoss >= 0 ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
                                            {gainLossPercent.toFixed(2)}%
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button
                                            onClick={() => handleEdit(inv)}
                                            className="text-indigo-600 hover:text-indigo-900 mr-3"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(inv.id)}
                                            className="text-red-600 hover:text-red-900"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Stacks;
