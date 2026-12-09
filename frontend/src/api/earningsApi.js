import { request } from './client'

export const getEarnings = () => request('/earnings').then((r) => r.data)
