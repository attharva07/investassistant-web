import apiClient from './client'

export const getPortfolio = () => apiClient.get('/finance/portfolio').then(r => r.data)
export const analyzeStock = (ticker) => apiClient.get(`/finance/analyze/${ticker}`).then(r => r.data)
export const uploadCSV = (file, reconcile = false) => {
  const form = new FormData()
  form.append('file', file)
  form.append('reconcile', reconcile)
  return apiClient.post('/finance/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)
}
export const logTrade = (data) => apiClient.post('/finance/trades', data).then(r => r.data)

export const getAccounts = () => apiClient.get('/finance/accounts').then(r => r.data)
export const createAccount = (data) => apiClient.post('/finance/accounts', data).then(r => r.data)
export const addAccountTransaction = (data) => apiClient.post('/finance/accounts/transaction', data).then(r => r.data)

export const getCards = () => apiClient.get('/finance/cards').then(r => r.data)
export const createCard = (data) => apiClient.post('/finance/cards', data).then(r => r.data)
export const addCardTransaction = (data) => apiClient.post('/finance/cards/transaction', data).then(r => r.data)

export const getBudgets = () => apiClient.get('/finance/budget').then(r => r.data)
export const createBudget = (data) => apiClient.post('/finance/budget', data).then(r => r.data)

export const getGoals = () => apiClient.get('/finance/goals').then(r => r.data)
export const createGoal = (data) => apiClient.post('/finance/goals', data).then(r => r.data)

export const getAlerts = () => apiClient.get('/finance/alerts').then(r => r.data)
export const createAlert = (data) => apiClient.post('/finance/alerts', data).then(r => r.data)
export const checkAlerts = () => apiClient.post('/finance/alerts/check').then(r => r.data)

export const getNetWorth = () => apiClient.get('/finance/net-worth').then(r => r.data)
export const getSummary = () => apiClient.get('/finance/summary').then(r => r.data)
export const getReport = (month, year) =>
  apiClient.get('/finance/report', { params: { month, year } }).then(r => r.data)

export const checkHealth = () => apiClient.get('/health').then(r => r.data)

export const createTransfer = (data) => apiClient.post('/finance/transfer', data).then(r => r.data)
export const getTransfers = () => apiClient.get('/finance/transfers').then(r => r.data)