import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import {
    CheckCircle2,
    AlertCircle,
    Search,
    Filter,
    Download,
    MoreVertical,
    ChevronDown,
    Split,
    EyeOff,
    Check
} from 'lucide-react';

const COLORS = ['#3B82F6', '#2DD4BF', '#A855F7', '#EC4899', '#F97316'];

export default function ReviewPage() {
    const [transactions, setTransactions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTxIds, setSelectedTxIds] = useState([]);
    const [targetCategory, setTargetCategory] = useState('');
    const [targetName, setTargetName] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // all, categorized, uncategorized
    const [sortConfig, setSortConfig] = useState({ key: 'transaction_date', direction: 'desc' });
    const [showExcluded, setShowExcluded] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [txRes, catRes] = await Promise.all([
                api.getTransactions(),
                api.getCategories()
            ]);
            setTransactions(txRes.data);
            setCategories(catRes.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const handleToggleExclude = async (txId, currentVal) => {
        try {
            await api.toggleExclude(txId, !currentVal);
            setTransactions(prev => prev.map(t => t.id === txId ? { ...t, is_excluded: !currentVal } : t));
        } catch (e) { console.error("Exclude error", e); }
    };

    const toggleSelect = (id) => {
        if (selectedTxIds.includes(id)) {
            setSelectedTxIds(selectedTxIds.filter(x => x !== id));
        } else {
            setSelectedTxIds([...selectedTxIds, id]);
        }
    };

    const handleLinkMerchants = async () => {
        if (!targetCategory || !targetName || selectedTxIds.length === 0) return;
        const rawMerchantsToLink = [...new Set(
            selectedTxIds.map(id => transactions.find(t => t.id === id)?.raw_merchant).filter(Boolean)
        )];
        try {
            await api.linkMerchant({
                raw_merchants: rawMerchantsToLink,
                normalized_merchant_name: targetName,
                category_id: parseInt(targetCategory)
            });
            setSelectedTxIds([]);
            setTargetName('');
            setTargetCategory('');
            fetchData();
        } catch (e) { alert("Failed to link"); }
    };

    // Filtered and Sorted transactions
    const filteredTx = transactions
        .filter(tx => {
            const matchesSearch =
                (tx.raw_merchant?.toLowerCase().includes(searchQuery.toLowerCase()) || false) ||
                (tx.normalized_merchant?.toLowerCase().includes(searchQuery.toLowerCase()) || false) ||
                (tx.category_name?.toLowerCase().includes(searchQuery.toLowerCase()) || false);

            const isCategorized = tx.category_name && tx.category_name !== 'Uncategorized';
            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'categorized' && isCategorized) ||
                (statusFilter === 'uncategorized' && !isCategorized);

            const matchesExcluded = showExcluded || !tx.is_excluded;

            return matchesSearch && matchesStatus && matchesExcluded;
        })
        .sort((a, b) => {
            const aVal = a[sortConfig.key];
            const bVal = b[sortConfig.key];
            if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });

    // Stats for the donut chart
    const sessionStats = [
        { name: 'Food', value: 400 },
        { name: 'Travel', value: 300 },
        { name: 'Bills', value: 150 },
        { name: 'Shopping', value: 200 },
        { name: 'Others', value: 100 },
    ];

    // Calculate alerts (uncategorized transactions, ignoring excluded ones)
    const alertsCount = transactions.filter(tx => !tx.is_excluded && (!tx.category_name || tx.category_name === 'Uncategorized')).length;

    if (loading) return (
        <div className="flex items-center justify-center h-[60vh]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-primary"></div>
        </div>
    );

    const SortIcon = ({ column }) => {
        if (sortConfig.key !== column) return <ChevronDown size={14} className="opacity-0 group-hover:opacity-50" />;
        return sortConfig.direction === 'asc' ? <ChevronDown size={14} className="rotate-180 transition-transform text-accent-primary" /> : <ChevronDown size={14} className="text-accent-primary" />;
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-700">

            {/* Page Header */}
            <header>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                    Categorization Workspace <span className="text-text-muted font-light px-2">&</span> <span className="text-text-secondary font-medium">Review</span>
                </h1>
                <p className="text-text-muted mt-1 text-sm">Premium, high-fidelity personal finance visual, created with Recharts.</p>
            </header>

            {/* Top Section: Table Header & Mini Donut */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Bulk Action / Stats Card */}
                <div className="lg:col-span-2 glass-card p-6 flex flex-col justify-between overflow-hidden relative border-l-4 border-l-accent-primary">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h3 className="text-lg font-semibold text-white">Transaction Review Table</h3>
                            <p className="text-xs text-text-muted mt-1">High-density rows and lucide-react icons. Inr Radium's processing engine is smooth.</p>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative group/filter">
                                <button className={`p-2 rounded-lg transition-colors ${statusFilter !== 'all' ? 'bg-accent-primary/20 text-accent-primary' : 'hover:bg-white/5 text-text-muted'}`}>
                                    <Filter size={18} />
                                </button>
                                <div className="absolute right-0 mt-2 w-48 bg-surface-lighter border border-white/10 rounded-xl shadow-2xl invisible group-hover/filter:visible z-50 p-2 space-y-1 backdrop-blur-xl">
                                    {['all', 'categorized', 'uncategorized'].map(s => (
                                        <button
                                            key={s}
                                            onClick={() => setStatusFilter(s)}
                                            className={`w-full text-left px-3 py-2 rounded-lg text-xs capitalize ${statusFilter === s ? 'bg-accent-primary/20 text-accent-primary font-bold' : 'text-text-secondary hover:bg-white/5'}`}
                                        >
                                            {s} Transactions
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button
                                onClick={() => setShowExcluded(!showExcluded)}
                                className={`p-2 rounded-lg transition-all flex items-center gap-2 text-xs font-semibold ${showExcluded ? 'bg-accent-pink/20 text-accent-pink ring-1 ring-accent-pink/30' : 'hover:bg-white/5 text-text-muted hover:text-white'}`}
                                title={showExcluded ? "Hiding excluded transactions" : "Showing all transactions"}
                            >
                                <EyeOff size={18} className={showExcluded ? "" : "opacity-40"} />
                                <span>{showExcluded ? "Excluded Shown" : "Excluded Hidden"}</span>
                            </button>
                            <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted">
                                <Download size={18} />
                            </button>
                        </div>
                    </div>

                    {selectedTxIds.length > 0 ? (
                        <div className="bg-accent-primary/10 border border-accent-primary/30 p-4 rounded-xl flex flex-wrap gap-4 items-center">
                            <span className="text-sm font-semibold text-accent-primary">{selectedTxIds.length} Selected</span>
                            <input
                                type="text"
                                placeholder="Normalized Name"
                                value={targetName}
                                onChange={(e) => setTargetName(e.target.value)}
                                className="bg-surface border border-white/10 rounded-lg px-3 py-1.5 text-sm focus:ring-1 focus:ring-accent-primary outline-none"
                            />
                            <select
                                value={targetCategory}
                                onChange={(e) => setTargetCategory(e.target.value)}
                                className="bg-surface border border-white/10 rounded-lg px-3 py-1.5 text-sm outline-none"
                            >
                                <option value="">Set Category</option>
                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <button
                                onClick={handleLinkMerchants}
                                className="bg-accent-primary text-white px-4 py-1.5 rounded-lg text-sm font-bold hover:bg-accent-primary/80 transition shadow-lg"
                            >
                                Link Selected
                            </button>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col justify-center">
                            <div className="flex items-center gap-1 text-text-muted text-[10px] uppercase tracking-widest font-bold mb-4">
                                <Check size={12} className="text-accent-secondary" />
                                {statusFilter === 'all' ? 'All Filters Active' : `Filtering by: ${statusFilter}`}
                            </div>
                            <div className="flex gap-8">
                                <div>
                                    <p className="text-2xl font-bold text-white">₹92,15,400</p>
                                    <p className="text-[10px] text-text-muted uppercase tracking-widest font-semibold mt-1">Total Parsed</p>
                                </div>
                                <div className="w-px bg-white/5 h-10" />
                                <div>
                                    <p className={`text-2xl font-bold ${alertsCount > 0 ? 'text-accent-pink' : 'text-accent-secondary'}`}>
                                        {alertsCount}
                                    </p>
                                    <p className="text-[10px] text-text-muted uppercase tracking-widest font-semibold mt-1">
                                        Action Required
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Current Session Donut Card */}
                <div className="glass-card p-6 flex flex-col items-center justify-between">
                    <div className="w-full flex justify-between items-center mb-2">
                        <h3 className="text-sm font-semibold text-white">Current Session Distribution</h3>
                        <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center">
                            <MoreVertical size={14} className="text-text-muted" />
                        </div>
                    </div>
                    <div className="flex items-center gap-4 w-full h-32">
                        <div className="w-1/2 h-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={sessionStats}
                                        innerRadius={30}
                                        outerRadius={45}
                                        paddingAngle={2}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {sessionStats.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="w-1/2 space-y-1">
                            {sessionStats.slice(0, 4).map((item, idx) => (
                                <div key={item.name} className="flex items-center justify-between text-[10px]">
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                                        <span className="text-text-secondary">{item.name}</span>
                                    </div>
                                    <span className="text-white font-medium">{item.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="w-full pt-4 border-t border-white/5 mt-2 flex justify-between items-center">
                        <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Smart Suggestions</span>
                        <span className="text-accent-secondary text-xs font-bold">22</span>
                    </div>
                </div>
            </div>

            {/* Table Container */}
            <div className="glass-card overflow-hidden">
                <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
                    <div className="flex items-center gap-4 text-text-muted">
                        <div className="flex items-center gap-1 px-3 py-1 bg-white/5 rounded-md border border-white/10 text-xs">
                            <span className="font-bold text-white tracking-widest uppercase">{statusFilter}</span>
                        </div>
                        <div className="flex items-center gap-1 px-3 py-1 bg-white/5 rounded-md border border-white/10 text-xs">
                            <Split size={12} />
                            <span className="font-bold text-white">{filteredTx.length} items</span>
                        </div>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
                        <input
                            type="text"
                            placeholder="Global Search..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-lg pl-9 pr-4 py-1.5 text-xs text-white focus:ring-1 focus:ring-accent-primary outline-none transition-all w-48 focus:w-64"
                        />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white/[0.02] text-[10px] font-bold text-text-muted uppercase tracking-widest border-b border-white/5">
                                <th className="px-6 py-4 w-12 text-center select-none">
                                    <input
                                        type="checkbox"
                                        className="rounded border-white/10 bg-surface text-accent-primary"
                                        onChange={(e) => {
                                            if (e.target.checked) setSelectedTxIds(filteredTx.map(t => t.id));
                                            else setSelectedTxIds([]);
                                        }}
                                        checked={selectedTxIds.length === filteredTx.length && filteredTx.length > 0}
                                    />
                                </th>
                                <th className="px-6 py-4 cursor-default text-center">Exclude</th>
                                <th className="px-6 py-4 cursor-default">Status</th>
                                <th className="px-6 py-4 cursor-pointer group hover:text-white" onClick={() => handleSort('transaction_date')}>
                                    <div className="flex items-center gap-1">Date <SortIcon column="transaction_date" /></div>
                                </th>
                                <th className="px-6 py-4 cursor-pointer group hover:text-white" onClick={() => handleSort('raw_merchant')}>
                                    <div className="flex items-center gap-1">Raw Merchant String <SortIcon column="raw_merchant" /></div>
                                </th>
                                <th className="px-6 py-4 cursor-pointer group hover:text-white" onClick={() => handleSort('normalized_merchant')}>
                                    <div className="flex items-center gap-1">Normalized <SortIcon column="normalized_merchant" /></div>
                                </th>
                                <th className="px-6 py-4">Account/Card</th>
                                <th className="px-6 py-4">Category</th>
                                <th className="px-6 py-4 text-right cursor-pointer group hover:text-white" onClick={() => handleSort('amount')}>
                                    <div className="flex items-center justify-end gap-1">Amount <SortIcon column="amount" /></div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {filteredTx.map(tx => (
                                <tr
                                    key={tx.id}
                                    className={`hover:bg-white/[0.02] transition-colors group ${selectedTxIds.includes(tx.id) ? 'bg-accent-primary/10' : ''} ${tx.is_excluded ? 'opacity-40 grayscale-[0.5]' : ''}`}
                                >
                                    <td className="px-6 py-4 text-center">
                                        <input
                                            type="checkbox"
                                            checked={selectedTxIds.includes(tx.id)}
                                            onChange={() => toggleSelect(tx.id)}
                                            className="rounded border-white/10 bg-surface text-accent-primary"
                                        />
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <button
                                            onClick={() => handleToggleExclude(tx.id, tx.is_excluded)}
                                            className={`p-1.5 rounded transition-colors ${tx.is_excluded ? 'bg-accent-pink/20 text-accent-pink' : 'text-text-muted hover:bg-white/5 hover:text-white'}`}
                                            title={tx.is_excluded ? "Show in spends" : "Exclude from spends"}
                                        >
                                            <EyeOff size={16} />
                                        </button>
                                    </td>
                                    <td className="px-6 py-4">
                                        {!tx.category_name || tx.category_name === 'Uncategorized' ? (
                                            <AlertCircle size={16} className="text-accent-pink" />
                                        ) : (
                                            <CheckCircle2 size={16} className="text-accent-secondary" />
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-[13px] text-text-secondary whitespace-nowrap">{tx.transaction_date}</td>
                                    <td className="px-6 py-4 text-[13px] text-white font-mono max-w-xs truncate" title={tx.raw_merchant}>
                                        {tx.raw_merchant}
                                    </td>
                                    <td className="px-6 py-4 text-[13px] font-medium text-text-primary">
                                        {tx.normalized_merchant || '-'}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-[11px] font-semibold text-text-muted px-2 py-0.5 border border-white/5 bg-white/5 rounded">
                                            {tx.source_account}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-1 group/row">
                                            <select
                                                className="bg-transparent text-[13px] text-text-secondary focus:text-white outline-none cursor-pointer pr-4 appearance-none"
                                                value={categories.find(c => c.name === tx.category_name)?.id || ""}
                                                onChange={(e) => {
                                                    const newCatId = e.target.value;
                                                    if (!newCatId) return;
                                                    api.updateTransactionCategory(tx.id, parseInt(newCatId)).then(() => fetchData());
                                                }}
                                            >
                                                <option value="" disabled>{tx.category_name || "Select..."}</option>
                                                {categories.map(c => <option key={c.id} value={c.id} className="bg-surface">{c.name}</option>)}
                                            </select>
                                            <ChevronDown size={14} className="text-text-muted group-hover/row:text-white transition-colors" />
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right text-[13px] font-bold text-white whitespace-nowrap">
                                        ₹{tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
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
