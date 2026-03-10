import React, { useEffect, useState } from "react";
import { api } from "../api";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";
import {
    CreditCard,
    TrendingUp,
    ArrowUpRight,
    ChevronDown
} from 'lucide-react';

const COLORS = ['#3B82F6', '#2DD4BF', '#A855F7', '#EC4899', '#F97316', '#6366F1', '#10B981', '#F59E0B'];

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-surface-lighter border border-white/10 p-3 rounded-lg shadow-xl backdrop-blur-md">
                <p className="text-xs font-semibold text-text-muted mb-2 uppercase tracking-wider">{label}</p>
                <div className="space-y-1">
                    {payload.map((entry, index) => (
                        <div key={index} className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-xs text-text-secondary">{entry.name}:</span>
                            <span className="text-xs font-bold text-white">₹{entry.value.toLocaleString('en-IN')}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

export default function CardTrends() {
    const [trends, setTrends] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await api.getCardTrends();
                setTrends(res.data);
            } catch (e) {
                console.error("Error fetching card trends", e);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center h-[60vh]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-primary"></div>
        </div>
    );

    const allCards = [...new Set(trends.flatMap(d => Object.keys(d).filter(k => k !== 'month')))];

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">

            {/* Page Header */}
            <header className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        Finance Intelligence <span className="text-text-muted font-light px-2">|</span> <span className="text-text-secondary font-medium">Card Analytics</span>
                    </h1>
                    <p className="text-text-muted mt-1 text-sm">Detailed breakdown of spends across your active credit and debit cards.</p>
                </div>
                <div className="flex gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-medium hover:bg-white/10 transition-colors">
                        <CreditCard size={16} />
                        <span>All Accounts</span>
                        <ChevronDown size={14} />
                    </button>
                </div>
            </header>

            {/* Main Trend Chart */}
            <div className="glass-card p-6 h-[500px] flex flex-col">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-white">Spend Per Card Over Time</h2>
                    <div className="flex items-center gap-2 text-accent-secondary text-xs font-bold bg-accent-secondary/10 px-2 py-1 rounded border border-accent-secondary/20">
                        <TrendingUp size={14} />
                        <span>UP 12% THIS MONTH</span>
                    </div>
                </div>
                <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trends} margin={{ top: 10, right: 30, left: 20, bottom: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748B', fontSize: 12 }}
                                dy={15}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748B', fontSize: 12 }}
                                tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                iconType="circle"
                                verticalAlign="top"
                                align="right"
                                wrapperStyle={{ paddingBottom: '30px', fontSize: '12px', color: '#94A3B8' }}
                            />
                            {allCards.map((card, idx) => (
                                <Line
                                    key={card}
                                    type="monotone"
                                    dataKey={card}
                                    stroke={COLORS[idx % COLORS.length]}
                                    strokeWidth={3}
                                    dot={{ r: 4, strokeWidth: 2, fill: '#12161F' }}
                                    activeDot={{ r: 6, strokeWidth: 0 }}
                                />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Account Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {allCards.map((card, idx) => {
                    const total = trends.reduce((sum, d) => sum + (d[card] || 0), 0);
                    const lastMonth = trends[trends.length - 1]?.[card] || 0;
                    return (
                        <div key={card} className="glass-card p-6 flex flex-col items-start glass-card-hover group">
                            <div className="w-10 h-10 rounded-xl mb-4 flex items-center justify-center text-white border border-white/10 bg-white/5 group-hover:bg-accent-primary/10 group-hover:border-accent-primary/50 transition-all shadow-inner">
                                <CreditCard size={20} className="group-hover:text-accent-primary transition-colors" />
                            </div>
                            <h3 className="text-sm font-semibold text-text-secondary truncate w-full">{card}</h3>
                            <p className="text-xl font-bold text-white mt-1">₹{total.toLocaleString('en-IN')}</p>

                            <div className="mt-4 pt-4 border-t border-white/5 w-full flex items-center justify-between">
                                <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Recent Spend</span>
                                <span className="text-xs font-bold text-text-secondary">₹{lastMonth.toLocaleString()}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
