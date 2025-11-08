import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { localDB } from '../lib/localdb'
import { analyzeSentiment } from '../lib/openai'
import { Heart, Smile, Meh, Frown, Calendar, TrendingUp } from 'lucide-react'

interface MoodEntry {
  id: string
  mood_label: string
  mood_score: number
  notes: string
  created_at: string
}

const moodOptions = [
  { label: 'Excellent', score: 10, icon: '🌟', color: 'from-green-500 to-emerald-500' },
  { label: 'Great', score: 9, icon: '😄', color: 'from-green-400 to-green-500' },
  { label: 'Good', score: 8, icon: '😊', color: 'from-blue-400 to-green-400' },
  { label: 'Pretty Good', score: 7, icon: '🙂', color: 'from-blue-400 to-blue-500' },
  { label: 'Okay', score: 6, icon: '😐', color: 'from-yellow-400 to-blue-400' },
  { label: 'Meh', score: 5, icon: '😑', color: 'from-yellow-400 to-yellow-500' },
  { label: 'Not Great', score: 4, icon: '😕', color: 'from-orange-400 to-yellow-400' },
  { label: 'Bad', score: 3, icon: '😞', color: 'from-orange-500 to-orange-400' },
  { label: 'Terrible', score: 2, icon: '😢', color: 'from-red-400 to-orange-500' },
  { label: 'Awful', score: 1, icon: '😭', color: 'from-red-500 to-red-400' },
]

export default function Mood() {
  const { user } = useAuth()
  const [selectedMood, setSelectedMood] = useState<typeof moodOptions[0] | null>(null)
  const [notes, setNotes] = useState('')
  const [recentMoods, setRecentMoods] = useState<MoodEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [todayMood, setTodayMood] = useState<MoodEntry | null>(null)

  useEffect(() => {
    if (user) {
      loadRecentMoods()
    }
  }, [user])

  const loadRecentMoods = async () => {
    if (!user) return

    const data = await localDB.select('moods', { user_id: user.id })
    const sortedData = data
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 7)

    setRecentMoods(sortedData)
    
    // Check if user already logged mood today
    const today = new Date().toISOString().split('T')[0]
    const todayEntry = sortedData.find(mood => 
      mood.created_at.split('T')[0] === today
    )
    setTodayMood(todayEntry || null)
  }

  const handleMoodSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMood || !user) return

    setLoading(true)

    try {
      // Analyze sentiment if notes provided
      let sentimentScore = selectedMood.score / 10
      if (notes.trim()) {
        const sentiment = await analyzeSentiment(notes)
        sentimentScore = (sentiment.score + 1) / 2 // Convert from -1,1 to 0,1 range
      }

      await localDB.insert('moods', {
        user_id: user.id,
        mood_label: selectedMood.label,
        mood_score: selectedMood.score,
        notes: notes.trim()
      })

      // Reset form
      setSelectedMood(null)
      setNotes('')
      
      // Reload moods
      await loadRecentMoods()
    } catch (error) {
      console.error('Error saving mood:', error)
    } finally {
      setLoading(false)
    }
  }

  const getMoodIcon = (score: number) => {
    if (score >= 8) return <Smile className="w-5 h-5 text-green-500" />
    if (score >= 5) return <Meh className="w-5 h-5 text-yellow-500" />
    return <Frown className="w-5 h-5 text-red-500" />
  }

  const getMoodColor = (score: number) => {
    if (score >= 8) return 'bg-green-100 text-green-800'
    if (score >= 5) return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-white/20 rounded-xl">
            <Heart className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-bold mb-2">Mood Tracker</h1>
            <p className="text-purple-100 text-lg">
              How are you feeling today? Let's check in with your emotions.
            </p>
          </div>
        </div>
      </div>

      {todayMood ? (
        <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              You've already logged your mood today!
            </h2>
            <p className="text-gray-600 mb-4">
              You're feeling <span className="font-semibold text-purple-600">{todayMood.mood_label}</span> today.
            </p>
            {todayMood.notes && (
              <div className="bg-purple-50 rounded-lg p-4 mb-6">
                <p className="text-gray-700 italic">"{todayMood.notes}"</p>
              </div>
            )}
            <button
              onClick={() => setTodayMood(null)}
              className="px-6 py-2 text-purple-600 hover:text-purple-800 font-medium"
            >
              Want to update your mood?
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleMoodSubmit} className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">How are you feeling today?</h2>
          
          {/* Mood Selection */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            {moodOptions.map((mood) => (
              <button
                key={mood.label}
                type="button"
                onClick={() => setSelectedMood(mood)}
                className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                  selectedMood?.label === mood.label
                    ? `bg-gradient-to-r ${mood.color} text-white border-transparent shadow-lg`
                    : 'border-gray-200 hover:border-purple-300 bg-gray-50 hover:bg-purple-50'
                }`}
              >
                <div className="text-2xl mb-2">{mood.icon}</div>
                <div className="text-sm font-medium">{mood.label}</div>
                <div className="text-xs opacity-75">{mood.score}/10</div>
              </button>
            ))}
          </div>

          {/* Notes */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Any thoughts or notes? (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What's contributing to how you feel today?"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              rows={3}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!selectedMood || loading}
            className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            {loading ? 'Saving...' : 'Log My Mood'}
          </button>
        </form>
      )}

      {/* Recent Moods */}
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Recent Moods</h2>
          <div className="flex items-center gap-2 text-purple-600">
            <TrendingUp className="w-5 h-5" />
            <span className="font-medium">Last 7 days</span>
          </div>
        </div>

        {recentMoods.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No mood entries yet. Start tracking today!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentMoods.map((mood) => (
              <div key={mood.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  {getMoodIcon(mood.mood_score)}
                  <div>
                    <p className="font-medium text-gray-800">{mood.mood_label}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(mood.created_at).toLocaleDateString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
                
                <div className="flex-1">
                  {mood.notes && (
                    <p className="text-sm text-gray-700 italic">"{mood.notes}"</p>
                  )}
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getMoodColor(mood.mood_score)}`}>
                  {mood.mood_score}/10
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}