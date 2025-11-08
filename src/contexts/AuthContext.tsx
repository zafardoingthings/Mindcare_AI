import React, { createContext, useContext, useEffect, useState } from 'react'
import { LocalAuth } from '../lib/localdb'

interface User {
  id: string
  email: string
  created_at: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session from localStorage
    const session = LocalAuth.getSession()
    setUser(session?.user ?? null)
    setLoading(false)
  }, [])

  const signIn = async (email: string, password: string) => {
    const result = await LocalAuth.signIn(email, password)
    if (result.user) {
      setUser(result.user)
    }
    return { error: result.error }
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    const result = await LocalAuth.signUp(email, password, fullName)
    return { error: result.error }
  }

  const signOut = async () => {
    LocalAuth.signOut()
    setUser(null)
  }

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}