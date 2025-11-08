import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { localDB } from '../lib/localdb'
import { Target, Plus, Check, X, CreditCard as Edit2, Trash2, Calendar } from 'lucide-react'

interface Goal {
  id: string
  title: string
  description: string
  completed: boolean
  created_at: string
  updated_at: string
}

export default function Goals() {
  const { user } = useAuth()
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: ''
  })

  useEffect(() => {
    if (user) {
      loadGoals()
    }
  }, [user])

  const loadGoals = async () => {
    if (!user) return

    const data = await localDB.select('goals', { user_id: user.id })
    const sortedData = data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    setGoals(sortedData)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !user) return

    setLoading(true)

    try {
      if (editingGoal) {
        // Update existing goal
        await localDB.update('goals', editingGoal.id, {
          title: formData.title.trim(),
          description: formData.description.trim(),
          updated_at: new Date().toISOString()
        })
      } else {
        // Create new goal
        await localDB.insert('goals', {
          user_id: user.id,
          title: formData.title.trim(),
          description: formData.description.trim(),
          completed: false,
          updated_at: new Date().toISOString()
        })
      }

      // Reset form
      setFormData({ title: '', description: '' })
      setShowForm(false)
      setEditingGoal(null)
      
      // Reload goals
      await loadGoals()
    } catch (error) {
      console.error('Error saving goal:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleGoalCompletion = async (goal: Goal) => {
    try {
      await localDB.update('goals', goal.id, {
        completed: !goal.completed,
        updated_at: new Date().toISOString()
      })

      await loadGoals()
    } catch (error) {
      console.error('Error updating goal:', error)
    }
  }

  const deleteGoal = async (goalId: string) => {
    if (!confirm('Are you sure you want to delete this goal?')) return

    try {
      await localDB.delete('goals', goalId)

      await loadGoals()
    } catch (error) {
      console.error('Error deleting goal:', error)
    }
  }

  const startEditing = (goal: Goal) => {
    setEditingGoal(goal)
    setFormData({
      title: goal.title,
      description: goal.description
    })
    setShowForm(true)
  }

  const cancelEditing = () => {
    setEditingGoal(null)
    setFormData({ title: '', description: '' })
    setShowForm(false)
  }

  const completedGoals = goals.filter(goal => goal.completed)
  const pendingGoals = goals.filter(goal => !goal.completed)

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 rounded-xl">
              <Target className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">Productivity Goals</h1>
              <p className="text-blue-100 text-lg">
                Set and track your goals to boost productivity
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white font-semibold rounded-xl transition-all duration-200 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Goal
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Total Goals</h3>
              <p className="text-2xl font-bold text-purple-600">{goals.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl">
              <Check className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Completed</h3>
              <p className="text-2xl font-bold text-green-600">{completedGoals.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">In Progress</h3>
              <p className="text-2xl font-bold text-orange-600">{pendingGoals.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Goal Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-8 shadow-lg border border-purple-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            {editingGoal ? 'Edit Goal' : 'Add New Goal'}
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Goal Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="What do you want to achieve?"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description (optional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Add more details about your goal..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                rows={3}
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              type="submit"
              disabled={loading || !formData.title.trim()}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : editingGoal ? 'Update Goal' : 'Add Goal'}
            </button>
            
            <button
              type="button"
              onClick={cancelEditing}
              className="px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-all duration-200"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Goals Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pending Goals */}
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-purple-100">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-orange-500" />
            In Progress ({pendingGoals.length})
          </h2>
          
          {pendingGoals.length === 0 ? (
            <div className="text-center py-8">
              <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No goals in progress. Add one to get started!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingGoals.map((goal) => (
                <div key={goal.id} className="p-4 bg-orange-50 rounded-xl border border-orange-100">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => toggleGoalCompletion(goal)}
                      className="w-6 h-6 border-2 border-orange-300 rounded-full hover:border-orange-500 transition-colors flex-shrink-0 mt-0.5"
                    />
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-800">{goal.title}</h3>
                      {goal.description && (
                        <p className="text-sm text-gray-600 mt-1">{goal.description}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-2">
                        Created {new Date(goal.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex gap-1">
                      <button
                        onClick={() => startEditing(goal)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteGoal(goal.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Completed Goals */}
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-purple-100">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Check className="w-5 h-5 text-green-500" />
            Completed ({completedGoals.length})
          </h2>
          
          {completedGoals.length === 0 ? (
            <div className="text-center py-8">
              <Check className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No completed goals yet. Keep working!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {completedGoals.map((goal) => (
                <div key={goal.id} className="p-4 bg-green-50 rounded-xl border border-green-100">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => toggleGoalCompletion(goal)}
                      className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-800 line-through">{goal.title}</h3>
                      {goal.description && (
                        <p className="text-sm text-gray-600 mt-1 line-through">{goal.description}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-2">
                        Completed {new Date(goal.updated_at).toLocaleDateString()}
                      </p>
                    </div>

                    <button
                      onClick={() => deleteGoal(goal.id)}
                      className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}