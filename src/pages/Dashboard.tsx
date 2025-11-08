import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { localDB } from '../lib/localdb'
import { MessageCircle, Target, Heart, BookOpen, TrendingUp, CircleCheck as CheckCircle, Circle, Sparkles, LogOut } from 'lucide-react'

interface DashboardStats {
  todayMood: string | null
  pendingTasks: number
  completedTasks: number
  totalJournalEntries: number
}

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const [stats, setStats] = useState<DashboardStats>({
    todayMood: null,
    pendingTasks: 0,
    completedTasks: 0,
    totalJournalEntries: 0
  })
  const [loading, setLoading] = useState(true)
  const [userName, setUserName] = useState('')

  useEffect(() => {
    if (user) {
      fetchDashboardData()
      fetchUserProfile()
    }
  }, [user])

  const fetchUserProfile = async () => {
    if (!user) return

    const data = await localDB.selectOne('profiles', { id: user.id })

    if (data?.full_name) {
      setUserName(data.full_name)
    } else {
      setUserName(user.email?.split('@')[0] || 'Friend')
    }
  }

  const fetchDashboardData = async () => {
    if (!user) return

    try {
      // Get today's mood
      const today = new Date().toISOString().split('T')[0]
      const allMoods = await localDB.select('moods', { user_id: user.id })
      const todayMoods = allMoods
        .filter(mood => mood.created_at.split('T')[0] === today)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

      // Get tasks
      const goalsData = await localDB.select('goals', { user_id: user.id })

      // Get journal entries
      const journalData = await localDB.select('journal_entries', { user_id: user.id })

      const completedTasks = goalsData.filter(goal => goal.completed).length
      const pendingTasks = goalsData.filter(goal => !goal.completed).length

      setStats({
        todayMood: todayMoods[0]?.mood_label || null,
        pendingTasks,
        completedTasks,
        totalJournalEntries: journalData.length
      })
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const quickActions = [
    {
      title: 'Mental Health Chat',
      description: 'Get therapeutic support and screening',
      link: '/chat',
      icon: MessageCircle,
      gradient: 'from-teal-500 to-cyan-500',
      bgGradient: 'from-teal-50 to-cyan-50'
    },
    {
      title: 'Wellness Goals',
      description: 'Set mental health and wellness goals',
      link: '/goals',
      icon: Target,
      gradient: 'from-blue-500 to-teal-500',
      bgGradient: 'from-blue-50 to-teal-50'
    },
    {
      title: 'Mood Screening',
      description: 'Track your mental health daily',
      link: '/mood',
      icon: Heart,
      gradient: 'from-cyan-500 to-blue-500',
      bgGradient: 'from-cyan-50 to-blue-50'
    },
    {
      title: 'Therapeutic Journal',
      description: 'Reflect and get AI insights',
      link: '/journal',
      icon: BookOpen,
      gradient: 'from-emerald-500 to-teal-500',
      bgGradient: 'from-emerald-50 to-teal-50'
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-teal-600 via-cyan-700 to-blue-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 rounded-xl">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Welcome back, {userName}!
              </h1>
              <p className="text-cyan-100 text-lg">
                {stats.todayMood 
                  ? `You're feeling ${stats.todayMood} today. How can I support you?`
                  : "How are you feeling today? Let's check in together."
                }
              </p>
            </div>
          </div>
          
          <button
            onClick={signOut}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-medium rounded-xl transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-lg border border-teal-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-xl">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Today's Mood</h3>
              <p className="text-2xl font-bold text-teal-600">
                {stats.todayMood || 'Not set'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-teal-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-blue-500 to-teal-500 rounded-xl">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Tasks</h3>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-green-600">{stats.completedTasks}</span>
                <span className="text-gray-400">/</span>
                <span className="text-xl font-semibold text-orange-500">
                  {stats.completedTasks + stats.pendingTasks}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-teal-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Journal Entries</h3>
              <p className="text-2xl font-bold text-teal-600">{stats.totalJournalEntries}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quickActions.map((action) => (
            <Link
              key={action.link}
              to={action.link}
              className="group block"
            >
              <div className={`bg-gradient-to-r ${action.bgGradient} rounded-xl p-6 border border-teal-100 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1`}>
                <div className="flex items-center gap-4">
                  <div className={`p-3 bg-gradient-to-r ${action.gradient} rounded-xl group-hover:scale-110 transition-transform duration-300`}>
                    <action.icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800 group-hover:text-teal-700 transition-colors">
                      {action.title}
                    </h3>
                    <p className="text-gray-600">
                      {action.description}
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl p-6 shadow-lg border border-teal-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Recent Activity</h2>
          <Link 
            to="/insights" 
            className="flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium"
          >
            <TrendingUp className="w-4 h-4" />
            View Insights
          </Link>
        </div>
        
        <div className="space-y-4">
          {stats.pendingTasks > 0 && (
            <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
              <Circle className="w-5 h-5 text-orange-500" />
              <span className="text-gray-700">
                You have {stats.pendingTasks} pending task{stats.pendingTasks !== 1 ? 's' : ''}
              </span>
            </div>
          )}
          
          {stats.completedTasks > 0 && (
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="text-gray-700">
                Great job! You've completed {stats.completedTasks} task{stats.completedTasks !== 1 ? 's' : ''}
              </span>
            </div>
          )}
          
          {!stats.todayMood && (
            <div className="flex items-center gap-3 p-3 bg-teal-50 rounded-lg">
              <Heart className="w-5 h-5 text-teal-500" />
              <span className="text-gray-700">
                Don't forget to check in with your mood today
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}