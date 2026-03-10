import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

export const api = {
    getCategories: () => axios.get(`${API_BASE}/categories`),
    getDashboardSummary: () => axios.get(`${API_BASE}/dashboard/summary`),
    getDashboardTrends: () => axios.get(`${API_BASE}/dashboard/trends`),
    getCardTrends: () => axios.get(`${API_BASE}/dashboard/card-trends`),
    getTransactions: () => axios.get(`${API_BASE}/transactions/review`),
    linkMerchant: (data) => axios.post(`${API_BASE}/merchants/link`, data),
    toggleExclude: (txId, isExcluded) =>
        axios.put(`${API_BASE}/transactions/${txId}/exclude?is_excluded=${isExcluded}`),
    updateTransactionCategory: (txId, categoryId) =>
        axios.put(`${API_BASE}/transactions/${txId}/category?category_id=${categoryId}`)
};
