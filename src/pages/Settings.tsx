import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { localDB, LocalAuth } from '../lib/localdb'
import { Settings as SettingsIcon, User, Download, Trash2, Save, Bell } from 'lucide-react'

interface Profile {
  full_name: string
  email: string
}

export default function Settings() {
  const { user, signOut } = useAuth()
  const [profile, setProfile] = useState<Profile>({ full_name: '', email: '' })
  const [loading, setLoading] = useState(false)
  const [notifications, setNotifications] = useState({
    dailyReminder: true,
    weeklyInsights: true,
    goalDeadlines: false
  })

  useEffect(() => {
    if (user) {
      loadProfile()
    }
  }, [user])

  const loadProfile = async () => {
    if (!user) return

    const data = await localDB.selectOne('profiles', { id: user.id })

    if (data) {
      setProfile(data)
    }
  }

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setLoading(true)

    try {
      await localDB.update('profiles', user.id, {
        full_name: profile.full_name,
        updated_at: new Date().toISOString()
      })

      alert('Profile updated successfully!')
    } catch (error) {
      console.error('Error updating profile:', error)
      alert('Error updating profile')
    } finally {
      setLoading(false)
    }
  }

  const exportData = async () => {
    if (!user) return

    try {
      const exportData = await localDB.exportAllData(user.id)

      // Create and download file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ai-companion-data-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting data:', error)
      alert('Error exporting data')
    }
  }

  const deleteAllData = async () => {
    if (!user) return

    const confirmDelete = confirm(
      'Are you sure you want to delete all your data? This action cannot be undone.'
    )

    if (!confirmDelete) return

    const confirmAgain = confirm(
      'This will permanently delete all your moods, goals, journal entries, and chat history. Type "DELETE" to confirm.'
    )

    if (!confirmAgain) return

    try {
      await localDB.clearAllUserData(user.id)

      alert('All data has been deleted successfully.')
    } catch (error) {
      console.error('Error deleting data:', error)
      alert('Error deleting data')
    }
  }

  const deleteAccount = async () => {
    if (!user) return

    const confirmDelete = confirm(
      'Are you sure you want to delete your account? This will permanently delete all your data and cannot be undone.'
    )

    if (!confirmDelete) return

    try {
      await LocalAuth.deleteAccount(user.id)
      
      alert('Account deleted successfully.')
    } catch (error) {
      console.error('Error deleting account:', error)
      alert('Error deleting account')
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-white/20 rounded-xl">
            <SettingsIcon className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-bold mb-2">Settings</h1>
            <p className="text-purple-100 text-lg">
              Manage your account, preferences, and data
            </p>
          </div>
        </div>
      </div>

      {/* Profile Settings */}
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <User className="w-6 h-6 text-purple-600" />
          Profile Information
        </h2>

        <form onSubmit={updateProfile} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name
            </label>
            <input
              type="text"
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={profile.email}
              disabled
              className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-500 cursor-not-allowed"
            />
            <p className="text-sm text-gray-500 mt-1">
              Email cannot be changed. Contact support if needed.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Updating...' : 'Update Profile'}
          </button>
        </form>
      </div>

      {/* Notification Settings */}
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <Bell className="w-6 h-6 text-purple-600" />
          Notification Preferences
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <h3 className="font-medium text-gray-800">Daily Mood Reminder</h3>
              <p className="text-sm text-gray-600">Get reminded to log your daily mood</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.dailyReminder}
                onChange={(e) => setNotifications({ ...notifications, dailyReminder: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <h3 className="font-medium text-gray-800">Weekly Insights</h3>
              <p className="text-sm text-gray-600">Receive weekly summaries of your progress</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.weeklyInsights}
                onChange={(e) => setNotifications({ ...notifications, weeklyInsights: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <h3 className="font-medium text-gray-800">Goal Deadline Alerts</h3>
              <p className="text-sm text-gray-600">Get notified about upcoming goal deadlines</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.goalDeadlines}
                onChange={(e) => setNotifications({ ...notifications, goalDeadlines: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>
        </div>

        <p className="text-sm text-gray-500 mt-4">
          Note: Notifications are currently for display purposes only. Implementation requires additional backend setup.
        </p>
      </div>

      {/* Data Management */}
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <Download className="w-6 h-6 text-purple-600" />
          Data Management
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl">
            <div>
              <h3 className="font-medium text-gray-800">Export Your Data</h3>
              <p className="text-sm text-gray-600">Download all your data in JSON format</p>
            </div>
            <button
              onClick={exportData}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>

          <div className="flex items-center justify-between p-4 bg-orange-50 rounded-xl">
            <div>
              <h3 className="font-medium text-gray-800">Clear All Data</h3>
              <p className="text-sm text-gray-600">Delete all your moods, goals, journal entries, and chats</p>
            </div>
            <button
              onClick={deleteAllData}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Clear Data
            </button>
          </div>

          <div className="flex items-center justify-between p-4 bg-red-50 rounded-xl">
            <div>
              <h3 className="font-medium text-gray-800">Delete Account</h3>
              <p className="text-sm text-gray-600">Permanently delete your account and all associated data</p>
            </div>
            <button
              onClick={deleteAccount}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* App Information */}
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">About AI Companion</h2>
        
        <div className="space-y-4 text-gray-600">
          <p>
            AI Companion is your personal emotional and productivity support system, 
            designed to help you track your moods, achieve your goals, and maintain 
            mental wellness through journaling and AI-powered insights.
          </p>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong className="text-gray-800">Version:</strong> 1.0.0
            </div>
            <div>
              <strong className="text-gray-800">Built with:</strong> React, Supabase, OpenAI
            </div>
            <div>
              <strong className="text-gray-800">Last Updated:</strong> {new Date().toLocaleDateString()}
            </div>
            <div>
              <strong className="text-gray-800">Support:</strong> Available 24/7
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}