import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { localDB } from '../lib/localdb'
import { generateAIInsights, analyzeSentiment } from '../lib/openai'
import { BookOpen, Plus, Calendar, Sparkles, Heart, TrendingUp } from 'lucide-react'

interface JournalEntry {
  id: string
  content: string
  ai_summary: string
  ai_insights: string
  sentiment_score: number
  created_at: string
}

export default function Journal() {
  const { user } = useAuth()
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [showForm, setShowForm] = useState(false)
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [aiProcessing, setAiProcessing] = useState(false)

  useEffect(() => {
    if (user) {
      loadJournalEntries()
    }
  }, [user])

  const loadJournalEntries = async () => {
    if (!user) return

    const data = await localDB.select('journal_entries', { user_id: user.id })
    const sortedData = data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    setEntries(sortedData)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() || !user) return

    setLoading(true)
    setAiProcessing(true)

    try {
      // First, save the entry
      const entryData = await localDB.insert('journal_entries', {
        user_id: user.id,
        content: content.trim(),
        ai_summary: '',
        ai_insights: '',
        sentiment_score: 0
      })

      // Generate AI insights
      const insights = await generateAIInsights(content.trim())
      const sentiment = await analyzeSentiment(content.trim())

      // Update with AI-generated content
      await localDB.update('journal_entries', entryData.id, {
        ai_summary: insights.summary,
        ai_insights: insights.insights,
        sentiment_score: sentiment.score
      })

      // Reset form
      setContent('')
      setShowForm(false)
      
      // Reload entries
      await loadJournalEntries()
    } catch (error) {
      console.error('Error saving journal entry:', error)
    } finally {
      setLoading(false)
      setAiProcessing(false)
    }
  }

  const getSentimentColor = (score: number) => {
    if (score > 0.2) return 'text-green-600 bg-green-50'
    if (score < -0.2) return 'text-red-600 bg-red-50'
    return 'text-yellow-600 bg-yellow-50'
  }

  const getSentimentLabel = (score: number) => {
    if (score > 0.2) return 'Positive'
    if (score < -0.2) return 'Negative'
    return 'Neutral'
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 rounded-xl">
              <BookOpen className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">Journal</h1>
              <p className="text-green-100 text-lg">
                Reflect on your thoughts and get AI-powered insights
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white font-semibold rounded-xl transition-all duration-200 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Entry
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Total Entries</h3>
              <p className="text-2xl font-bold text-teal-600">{entries.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">AI Insights</h3>
              <p className="text-2xl font-bold text-purple-600">
                {entries.filter(e => e.ai_insights).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Avg. Sentiment</h3>
              <p className="text-2xl font-bold text-rose-600">
                {entries.length > 0 
                  ? getSentimentLabel(entries.reduce((sum, e) => sum + e.sentiment_score, 0) / entries.length)
                  : 'N/A'
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Journal Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">New Journal Entry</h2>
          
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              What's on your mind today?
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write about your thoughts, feelings, experiences, or anything that comes to mind..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
              rows={8}
              required
            />
          </div>

          {aiProcessing && (
            <div className="mb-6 p-4 bg-purple-50 rounded-xl border border-purple-200">
              <div className="flex items-center gap-3">
                <div className="animate-spin w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full"></div>
                <p className="text-purple-700 font-medium">AI is analyzing your entry and generating insights...</p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading || !content.trim()}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Save Entry'}
            </button>
            
            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                setContent('')
              }}
              className="px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-all duration-200"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Journal Entries */}
      <div className="space-y-6">
        {entries.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 shadow-lg border border-purple-100 text-center">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Start Your Journal Journey
            </h3>
            <p className="text-gray-600 mb-6">
              Begin reflecting on your thoughts and experiences. Our AI will provide insights to help you grow.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-semibold rounded-xl shadow-lg transition-all duration-200"
            >
              Write Your First Entry
            </button>
          </div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-gray-500" />
                  <span className="text-gray-600">
                    {new Date(entry.created_at).toLocaleDateString([], {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
                
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getSentimentColor(entry.sentiment_score)}`}>
                  {getSentimentLabel(entry.sentiment_score)}
                </span>
              </div>

              <div className="prose max-w-none mb-6">
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {entry.content}
                </p>
              </div>

              {entry.ai_summary && (
                <div className="border-t border-gray-200 pt-6 space-y-4">
                  <div className="bg-blue-50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-blue-600" />
                      <h4 className="font-semibold text-blue-800">AI Summary</h4>
                    </div>
                    <p className="text-blue-700">{entry.ai_summary}</p>
                  </div>

                  {entry.ai_insights && (
                    <div className="bg-purple-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-4 h-4 text-purple-600" />
                        <h4 className="font-semibold text-purple-800">AI Insights</h4>
                      </div>
                      <p className="text-purple-700">{entry.ai_insights}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}