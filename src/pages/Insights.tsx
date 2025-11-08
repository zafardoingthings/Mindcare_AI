import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { localDB } from '../lib/localdb'
import { TrendingUp, Heart, Target, BookOpen, Calendar, ChartBar as BarChart3 } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

interface MoodData {
  date: string
  mood_score: number
  mood_label: string
}

interface InsightStats {
  totalMoods: number
  avgMoodScore: number
  totalGoals: number
  completedGoals: number
  totalJournalEntries: number
  avgSentiment: number
}

export default function Insights() {
  const { user } = useAuth()
  const [moodData, setMoodData] = useState<MoodData[]>([])
  const [stats, setStats] = useState<InsightStats>({
    totalMoods: 0,
    avgMoodScore: 0,
    totalGoals: 0,
    completedGoals: 0,
    totalJournalEntries: 0,
    avgSentiment: 0
  })
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')

  useEffect(() => {
    if (user) {
      loadInsightsData()
    }
  }, [user, timeRange])

  const loadInsightsData = async () => {
    if (!user) return

    setLoading(true)

    try {
      const now = new Date()
      const daysBack = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90
      const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000)

      // Load mood data
      const allMoods = await localDB.select('moods', { user_id: user.id })
      const moodsData = allMoods
        .filter(mood => new Date(mood.created_at) >= startDate)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

      // Load goals data
      const goalsData = await localDB.select('goals', { user_id: user.id })

      // Load journal data
      const allJournals = await localDB.select('journal_entries', { user_id: user.id })
      const journalData = allJournals.filter(entry => new Date(entry.created_at) >= startDate)

      // Process mood data for chart
      const processedMoodData = moodsData.map(mood => ({
        date: new Date(mood.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        mood_score: mood.mood_score,
        mood_label: mood.mood_label
      }))

      // Calculate stats
      const completedGoalsCount = goalsData.filter(goal => goal.completed).length
      const avgMood = moodsData.length ? moodsData.reduce((sum, mood) => sum + mood.mood_score, 0) / moodsData.length : 0
      const avgSentiment = journalData.length ? journalData.reduce((sum, entry) => sum + entry.sentiment_score, 0) / journalData.length : 0

      setMoodData(processedMoodData)
      setStats({
        totalMoods: moodsData.length,
        avgMoodScore: avgMood,
        totalGoals: goalsData.length,
        completedGoals: completedGoalsCount,
        totalJournalEntries: journalData.length,
        avgSentiment
      })
    } catch (error) {
      console.error('Error loading insights data:', error)
    } finally {
      setLoading(false)
    }
  }

  const completionRate = stats.totalGoals > 0 ? (stats.completedGoals / stats.totalGoals) * 100 : 0

  const getSentimentLabel = (score: number) => {
    if (score > 0.2) return 'Positive'
    if (score < -0.2) return 'Negative'
    return 'Neutral'
  }

  const getSentimentColor = (score: number) => {
    if (score > 0.2) return 'text-green-600'
    if (score < -0.2) return 'text-red-600'
    return 'text-yellow-600'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 rounded-xl">
              <TrendingUp className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">Insights & Analytics</h1>
              <p className="text-purple-100 text-lg">
                Visualize your emotional and productivity journey
              </p>
            </div>
          </div>
          
          <div className="flex gap-2">
            {[
              { label: '7 Days', value: '7d' as const },
              { label: '30 Days', value: '30d' as const },
              { label: '90 Days', value: '90d' as const }
            ].map(({ label, value }) => (
              <button
                key={value}
                onClick={() => setTimeRange(value)}
                className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  timeRange === value
                    ? 'bg-white text-purple-600'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Avg Mood Score</h3>
              <p className="text-2xl font-bold text-purple-600">
                {stats.avgMoodScore.toFixed(1)}/10
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Goal Completion</h3>
              <p className="text-2xl font-bold text-blue-600">
                {completionRate.toFixed(0)}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Journal Entries</h3>
              <p className="text-2xl font-bold text-teal-600">
                {stats.totalJournalEntries}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600">Avg Sentiment</h3>
              <p className={`text-2xl font-bold ${getSentimentColor(stats.avgSentiment)}`}>
                {getSentimentLabel(stats.avgSentiment)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mood Trend Chart */}
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-purple-600" />
          Mood Trends
        </h2>
        
        {moodData.length === 0 ? (
          <div className="text-center py-12">
            <Heart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No mood data available for the selected time range.</p>
          </div>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={moodData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="date" 
                  stroke="#666"
                  fontSize={12}
                />
                <YAxis 
                  domain={[1, 10]}
                  stroke="#666"
                  fontSize={12}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }}
                  formatter={(value: any, name: string) => [
                    `${value}/10`,
                    'Mood Score'
                  ]}
                  labelFormatter={(label: string) => `Date: ${label}`}
                />
                <Line 
                  type="monotone" 
                  dataKey="mood_score" 
                  stroke="url(#gradient)" 
                  strokeWidth={3}
                  dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: '#8b5cf6' }}
                />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#ec4899" />
                  </linearGradient>
                </defs>
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Activity Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-blue-600" />
            Activity Summary
          </h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-purple-50 rounded-xl">
              <div className="flex items-center gap-3">
                <Heart className="w-5 h-5 text-purple-600" />
                <span className="font-medium text-gray-800">Mood Check-ins</span>
              </div>
              <span className="text-2xl font-bold text-purple-600">{stats.totalMoods}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl">
              <div className="flex items-center gap-3">
                <Target className="w-5 h-5 text-blue-600" />
                <span className="font-medium text-gray-800">Goals Created</span>
              </div>
              <span className="text-2xl font-bold text-blue-600">{stats.totalGoals}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl">
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-800">Journal Entries</span>
              </div>
              <span className="text-2xl font-bold text-green-600">{stats.totalJournalEntries}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Key Insights</h2>
          
          <div className="space-y-4">
            {stats.avgMoodScore > 7 && (
              <div className="p-4 bg-green-50 rounded-xl border-l-4 border-green-500">
                <p className="text-green-800 font-medium">🌟 Great mood trends!</p>
                <p className="text-green-700 text-sm mt-1">
                  Your average mood score is {stats.avgMoodScore.toFixed(1)}/10. Keep up the positive energy!
                </p>
              </div>
            )}

            {completionRate > 70 && (
              <div className="p-4 bg-blue-50 rounded-xl border-l-4 border-blue-500">
                <p className="text-blue-800 font-medium">🎯 Excellent goal completion!</p>
                <p className="text-blue-700 text-sm mt-1">
                  You've completed {completionRate.toFixed(0)}% of your goals. Outstanding productivity!
                </p>
              </div>
            )}

            {stats.totalJournalEntries > 5 && (
              <div className="p-4 bg-purple-50 rounded-xl border-l-4 border-purple-500">
                <p className="text-purple-800 font-medium">📝 Active journaling habit!</p>
                <p className="text-purple-700 text-sm mt-1">
                  You've written {stats.totalJournalEntries} entries. Self-reflection is key to growth!
                </p>
              </div>
            )}

            {stats.avgSentiment > 0.3 && (
              <div className="p-4 bg-pink-50 rounded-xl border-l-4 border-pink-500">
                <p className="text-pink-800 font-medium">💝 Positive mindset!</p>
                <p className="text-pink-700 text-sm mt-1">
                  Your journal entries show a positive sentiment pattern. Great mental health!
                </p>
              </div>
            )}

            {stats.totalMoods < 3 && stats.totalGoals < 2 && stats.totalJournalEntries < 2 && (
              <div className="p-4 bg-orange-50 rounded-xl border-l-4 border-orange-500">
                <p className="text-orange-800 font-medium">🚀 Just getting started!</p>
                <p className="text-orange-700 text-sm mt-1">
                  Try logging your mood daily, setting some goals, and journaling to see more insights.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}