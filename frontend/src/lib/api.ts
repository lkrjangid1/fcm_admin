import axios, { AxiosInstance, AxiosError } from 'axios'
import { auth } from './firebase'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'

class ApiClient {
  private client: AxiosInstance

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      async (config) => {
        const user = auth.currentUser
        if (user) {
          const token = await user.getIdToken()
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => {
        return Promise.reject(error)
      }
    )

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Handle unauthorized - redirect to login
          if (typeof window !== 'undefined') {
            window.location.href = '/login'
          }
        }
        return Promise.reject(error)
      }
    )
  }

  // Notifications
  async getNotifications() {
    const { data } = await this.client.get('/notifications')
    return data
  }

  async getNotification(id: string) {
    const { data } = await this.client.get(`/notifications/${id}`)
    return data
  }

  async createNotification(payload: any) {
    const { data } = await this.client.post('/notifications', payload)
    return data
  }

  async updateNotification(id: string, payload: any) {
    const { data } = await this.client.put(`/notifications/${id}`, payload)
    return data
  }

  async deleteNotification(id: string) {
    const { data } = await this.client.delete(`/notifications/${id}`)
    return data
  }

  async previewNotification(id: string, platforms?: string[]) {
    const { data } = await this.client.post(`/notifications/${id}/preview`, { platforms })
    return data
  }

  // Campaigns
  async getCampaigns(params?: any) {
    const { data } = await this.client.get('/campaigns', { params })
    return data
  }

  async getCampaign(id: string) {
    const { data } = await this.client.get(`/campaigns/${id}`)
    return data
  }

  async createCampaign(payload: any) {
    const { data } = await this.client.post('/campaigns', payload)
    return data
  }

  async updateCampaign(id: string, payload: any) {
    const { data } = await this.client.put(`/campaigns/${id}`, payload)
    return data
  }

  async deleteCampaign(id: string) {
    const { data } = await this.client.delete(`/campaigns/${id}`)
    return data
  }

  async sendCampaign(id: string) {
    const { data } = await this.client.post(`/campaigns/${id}/send`)
    return data
  }

  async cancelCampaign(id: string) {
    const { data } = await this.client.post(`/campaigns/${id}/cancel`)
    return data
  }

  async retryCampaign(id: string) {
    const { data } = await this.client.post(`/campaigns/${id}/retry`)
    return data
  }

  // Schedules
  async getSchedules() {
    const { data } = await this.client.get('/schedules')
    return data
  }

  async getSchedule(id: string) {
    const { data } = await this.client.get(`/schedules/${id}`)
    return data
  }

  async createSchedule(payload: any) {
    const { data } = await this.client.post('/schedules', payload)
    return data
  }

  async updateSchedule(id: string, payload: any) {
    const { data } = await this.client.put(`/schedules/${id}`, payload)
    return data
  }

  async deleteSchedule(id: string) {
    const { data } = await this.client.delete(`/schedules/${id}`)
    return data
  }

  async pauseSchedule(id: string) {
    const { data } = await this.client.post(`/schedules/${id}/pause`)
    return data
  }

  async resumeSchedule(id: string) {
    const { data } = await this.client.post(`/schedules/${id}/resume`)
    return data
  }

  // Segments
  async getSegments() {
    const { data } = await this.client.get('/segments')
    return data
  }

  async getSegment(id: string) {
    const { data } = await this.client.get(`/segments/${id}`)
    return data
  }

  async createSegment(payload: any) {
    const { data } = await this.client.post('/segments', payload)
    return data
  }

  async updateSegment(id: string, payload: any) {
    const { data } = await this.client.put(`/segments/${id}`, payload)
    return data
  }

  async deleteSegment(id: string) {
    const { data } = await this.client.delete(`/segments/${id}`)
    return data
  }

  async estimateSegment(id: string) {
    const { data } = await this.client.get(`/segments/${id}/estimate`)
    return data
  }

  // Topics
  async getTopics() {
    const { data } = await this.client.get('/topics')
    return data
  }

  async getTopic(id: string) {
    const { data } = await this.client.get(`/topics/${id}`)
    return data
  }

  async createTopic(payload: any) {
    const { data } = await this.client.post('/topics', payload)
    return data
  }

  async updateTopic(id: string, payload: any) {
    const { data } = await this.client.put(`/topics/${id}`, payload)
    return data
  }

  async deleteTopic(id: string) {
    const { data } = await this.client.delete(`/topics/${id}`)
    return data
  }

  async subscribeToTopic(topicId: string, tokens: string[]) {
    const { data } = await this.client.post(`/topics/${topicId}/subscribe`, { tokens })
    return data
  }

  async unsubscribeFromTopic(topicId: string, tokens: string[]) {
    const { data } = await this.client.post(`/topics/${topicId}/unsubscribe`, { tokens })
    return data
  }

  // Analytics
  async getAnalyticsOverview() {
    const { data } = await this.client.get('/analytics/overview')
    return data
  }

  async getCampaignAnalytics(id: string) {
    const { data } = await this.client.get(`/analytics/campaigns/${id}`)
    return data
  }

  async getDeliveryLogs(params?: any) {
    const { data } = await this.client.get('/analytics/delivery-logs', { params })
    return data
  }

  async exportAnalytics(format: 'csv' | 'json', params?: any) {
    const { data } = await this.client.post('/analytics/export', { format, ...params })
    return data
  }

  // Users
  async getUsers() {
    const { data } = await this.client.get('/users')
    return data
  }

  async getUser(id: string) {
    const { data } = await this.client.get(`/users/${id}`)
    return data
  }

  async createUser(payload: any) {
    const { data } = await this.client.post('/users', payload)
    return data
  }

  async updateUser(id: string, payload: any) {
    const { data } = await this.client.put(`/users/${id}`, payload)
    return data
  }

  async deleteUser(id: string) {
    const { data } = await this.client.delete(`/users/${id}`)
    return data
  }

  async updateUserRole(id: string, role: string) {
    const { data } = await this.client.put(`/users/${id}/role`, { role })
    return data
  }

  // Audit
  async getAuditLogs(params?: any) {
    const { data } = await this.client.get('/audit/logs', { params })
    return data
  }

  // Auth
  async getProfile() {
    const { data } = await this.client.get('/auth/profile')
    return data
  }
}

export const api = new ApiClient()
