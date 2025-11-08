import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { localDB } from '../lib/localdb'
import { callOpenAI, ChatMessage as OpenAIChatMessage } from '../lib/openai'
import { Send, Bot, User, Sparkles } from 'lucide-react'

interface ChatMessage {
  id: string
  message: string
  is_user: boolean
  created_at: string
}

export default function Chat() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (user) {
      loadChatHistory()
    }
  }, [user])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const loadChatHistory = async () => {
    if (!user) return

    const data = await localDB.select('chat_messages', { user_id: user.id })
    const sortedData = data
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .slice(-50) // Get last 50 messages

    setMessages(sortedData)
  }

  const getUserContext = async () => {
    if (!user) return {}

    try {
      // Get recent mood
      const allMoods = await localDB.select('moods', { user_id: user.id })
      const moodData = allMoods
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 1)

      // Get recent goals
      const allGoals = await localDB.select('goals', { user_id: user.id })
      const goalsData = allGoals
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5)

      // Get recent journal entry
      const allJournals = await localDB.select('journal_entries', { user_id: user.id })
      const journalData = allJournals
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 1)

      return {
        recentMood: moodData[0],
        recentGoals: goalsData,
        recentJournal: journalData[0]
      }
    } catch (error) {
      console.error('Error getting user context:', error)
      return {}
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputMessage.trim() || loading || !user) return

    const userMessage = inputMessage.trim()
    setInputMessage('')
    setLoading(true)
    setIsTyping(true)

    try {
      // Save user message to database
      const userMsgData = await localDB.insert('chat_messages', {
        user_id: user.id,
        message: userMessage,
        is_user: true,
        context_data: {}
      })

      setMessages(prev => [...prev, userMsgData])

      // Get user context for AI
      const context = await getUserContext()

      // Prepare AI messages
      const aiMessages: OpenAIChatMessage[] = [
        {
          role: 'system',
          content: `You are an empathetic AI companion providing emotional and productivity support. 
          
          User context:
          ${context.recentMood ? `Recent mood: ${context.recentMood.mood_label} (${context.recentMood.mood_score}/10)` : 'No recent mood data'}
          ${context.recentGoals ? `Recent goals: ${context.recentGoals.map(g => `${g.title} (${g.completed ? 'completed' : 'pending'})`).join(', ')}` : 'No recent goals'}
          ${context.recentJournal ? `Recent journal insight: ${context.recentJournal.ai_insights}` : 'No recent journal entries'}
          
          You are a mental health screening and support AI. Provide therapeutic responses focused on:
          1. Early screening for mental health concerns
          2. Emotional support and validation
          3. Coping strategies and therapeutic techniques
          4. When appropriate, suggest professional help
          
          Keep responses professional yet warm, and always prioritize user safety.`
        },
        {
          role: 'user',
          content: userMessage
        }
      ]

      // Get AI response
      const aiResponse = await callOpenAI(aiMessages)

      // Save AI message to database
      const aiMsgData = await localDB.insert('chat_messages', {
        user_id: user.id,
        message: aiResponse,
        is_user: false,
        context_data: context
      })

      setMessages(prev => [...prev, aiMsgData])
    } catch (error) {
      console.error('Error sending message:', error)
      // Add error message
      const errorMessage: ChatMessage = {
        id: Date.now().toString(),
        message: "I'm sorry, I'm having trouble responding right now. Please try again.",
        is_user: false,
        created_at: new Date().toISOString()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
      setIsTyping(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 to-cyan-600 rounded-t-2xl p-6 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-white/20 rounded-xl">
            <Bot className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">MindCare AI Therapist</h1>
            <p className="text-cyan-100">Your mental health companion for screening and support</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 bg-white rounded-b-2xl shadow-lg overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                Welcome to MindCare AI!
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                I'm here to provide mental health screening, therapeutic support, and guidance. 
                Share what's on your mind, and let's explore your mental wellness together.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.is_user ? 'justify-end' : 'justify-start'
                }`}
              >
                {!message.is_user && (
                  <div className="w-8 h-8 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                )}
                
                <div
                  className={`max-w-sm lg:max-w-md xl:max-w-lg px-4 py-3 rounded-2xl ${
                    message.is_user
                      ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-white ml-auto'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.message}</p>
                  <p className={`text-xs mt-2 ${
                    message.is_user ? 'text-cyan-100' : 'text-gray-500'
                  }`}>
                    {new Date(message.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>

                {message.is_user && (
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
            ))
          )}

          {isTyping && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-gray-100 text-gray-800 px-4 py-3 rounded-2xl">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-200 p-4">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Share your thoughts and feelings..."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !inputMessage.trim()}
              className="px-6 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white rounded-xl font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}