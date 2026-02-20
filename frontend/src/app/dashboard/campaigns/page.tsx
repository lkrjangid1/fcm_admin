'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, Send, XCircle, RefreshCw, Eye } from 'lucide-react'
import { formatDate, getStatusColor, formatNumber } from '@/lib/utils'
import toast from 'react-hot-toast'
import Link from 'next/link'

export default function CampaignsPage() {
  const queryClient = useQueryClient()

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: () => api.getCampaigns(),
  })

  const sendMutation = useMutation({
    mutationFn: (id: string) => api.sendCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      toast.success('Campaign sent successfully')
    },
    onError: () => {
      toast.error('Failed to send campaign')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.cancelCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      toast.success('Campaign cancelled')
    },
    onError: () => {
      toast.error('Failed to cancel campaign')
    },
  })

  const retryMutation = useMutation({
    mutationFn: (id: string) => api.retryCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      toast.success('Campaign retry initiated')
    },
    onError: () => {
      toast.error('Failed to retry campaign')
    },
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Campaigns</h1>
          <p className="mt-2 text-sm text-gray-700">
            Create and manage notification campaigns
          </p>
        </div>
        <Link href="/dashboard/campaigns/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Campaign
          </Button>
        </Link>
      </div>

      {campaigns && campaigns.length > 0 ? (
        <div className="space-y-4">
          {campaigns.map((campaign: any) => (
            <Card key={campaign.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {campaign.name}
                      </h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(campaign.status)}`}>
                        {campaign.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">{campaign.description}</p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-gray-500">Targeted</p>
                        <p className="text-lg font-semibold">
                          {formatNumber(campaign.execution?.totalTargeted || 0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Sent</p>
                        <p className="text-lg font-semibold text-green-600">
                          {formatNumber(campaign.execution?.totalSent || 0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Failed</p>
                        <p className="text-lg font-semibold text-red-600">
                          {formatNumber(campaign.execution?.totalFailed || 0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Delivery Rate</p>
                        <p className="text-lg font-semibold">
                          {campaign.analytics?.deliveryRate?.toFixed(1) || 0}%
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>Created {formatDate(campaign.createdAt)}</span>
                      <span>•</span>
                      <span className="capitalize">{campaign.targeting?.type} targeting</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 ml-4">
                    <Link href={`/dashboard/campaigns/${campaign.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </Link>

                    {campaign.status === 'draft' && (
                      <Button
                        size="sm"
                        onClick={() => sendMutation.mutate(campaign.id)}
                        disabled={sendMutation.isPending}
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Send
                      </Button>
                    )}

                    {campaign.status === 'processing' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => cancelMutation.mutate(campaign.id)}
                        disabled={cancelMutation.isPending}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Cancel
                      </Button>
                    )}

                    {campaign.status === 'failed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => retryMutation.mutate(campaign.id)}
                        disabled={retryMutation.isPending}
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Retry
                      </Button>
                    )}
                  </div>
                </div>

                {campaign.execution?.batchesTotal > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                      <span>Progress</span>
                      <span>
                        {campaign.execution.batchesCompleted} / {campaign.execution.batchesTotal} batches
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{
                          width: `${(campaign.execution.batchesCompleted / campaign.execution.batchesTotal) * 100}%`
                        }}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Send className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns yet</h3>
            <p className="text-gray-500 mb-6">Create your first campaign to start sending notifications</p>
            <Link href="/dashboard/campaigns/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Campaign
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
