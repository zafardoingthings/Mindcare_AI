// Local database implementation using IndexedDB and localStorage
import { openDB, DBSchema, IDBPDatabase } from 'idb'

// Database schema interface
interface AppDB extends DBSchema {
  profiles: {
    key: string
    value: {
      id: string
      email: string
      full_name: string
      created_at: string
      updated_at: string
    }
  }
  moods: {
    key: string
    value: {
      id: string
      user_id: string
      mood_label: string
      mood_score: number
      notes: string
      created_at: string
    }
  }
  goals: {
    key: string
    value: {
      id: string
      user_id: string
      title: string
      description: string
      completed: boolean
      created_at: string
      updated_at: string
    }
  }
  journal_entries: {
    key: string
    value: {
      id: string
      user_id: string
      content: string
      ai_summary: string
      ai_insights: string
      sentiment_score: number
      created_at: string
    }
  }
  chat_messages: {
    key: string
    value: {
      id: string
      user_id: string
      message: string
      is_user: boolean
      context_data: any
      created_at: string
    }
  }
}

class LocalDatabase {
  private db: IDBPDatabase<AppDB> | null = null

  async init() {
    if (this.db) return this.db

    this.db = await openDB<AppDB>('ai-companion-db', 1, {
      upgrade(db) {
        // Create object stores
        if (!db.objectStoreNames.contains('profiles')) {
          db.createObjectStore('profiles', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('moods')) {
          const moodStore = db.createObjectStore('moods', { keyPath: 'id' })
          moodStore.createIndex('user_id', 'user_id')
          moodStore.createIndex('created_at', 'created_at')
        }
        if (!db.objectStoreNames.contains('goals')) {
          const goalStore = db.createObjectStore('goals', { keyPath: 'id' })
          goalStore.createIndex('user_id', 'user_id')
        }
        if (!db.objectStoreNames.contains('journal_entries')) {
          const journalStore = db.createObjectStore('journal_entries', { keyPath: 'id' })
          journalStore.createIndex('user_id', 'user_id')
          journalStore.createIndex('created_at', 'created_at')
        }
        if (!db.objectStoreNames.contains('chat_messages')) {
          const chatStore = db.createObjectStore('chat_messages', { keyPath: 'id' })
          chatStore.createIndex('user_id', 'user_id')
          chatStore.createIndex('created_at', 'created_at')
        }
      },
    })

    return this.db
  }

  // Generate UUID
  private generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0
      const v = c == 'x' ? r : (r & 0x3 | 0x8)
      return v.toString(16)
    })
  }

  // Generic CRUD operations
  async insert<T extends keyof AppDB>(table: T, data: Omit<AppDB[T]['value'], 'id' | 'created_at'> & Partial<Pick<AppDB[T]['value'], 'id' | 'created_at'>>): Promise<AppDB[T]['value']> {
    const db = await this.init()
    const record = {
      ...data,
      id: data.id || this.generateId(),
      created_at: data.created_at || new Date().toISOString(),
    } as AppDB[T]['value']

    await db.add(table, record)
    return record
  }

  async select<T extends keyof AppDB>(table: T, filters?: Partial<AppDB[T]['value']>): Promise<AppDB[T]['value'][]> {
    const db = await this.init()
    const allRecords = await db.getAll(table)
    
    if (!filters) return allRecords

    return allRecords.filter(record => {
      return Object.entries(filters).every(([key, value]) => {
        return record[key as keyof AppDB[T]['value']] === value
      })
    })
  }

  async selectOne<T extends keyof AppDB>(table: T, filters: Partial<AppDB[T]['value']>): Promise<AppDB[T]['value'] | null> {
    const results = await this.select(table, filters)
    return results[0] || null
  }

  async update<T extends keyof AppDB>(table: T, id: string, updates: Partial<AppDB[T]['value']>): Promise<void> {
    const db = await this.init()
    const existing = await db.get(table, id)
    if (!existing) throw new Error('Record not found')

    const updated = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    }

    await db.put(table, updated)
  }

  async delete<T extends keyof AppDB>(table: T, id: string): Promise<void> {
    const db = await this.init()
    await db.delete(table, id)
  }

  async deleteWhere<T extends keyof AppDB>(table: T, filters: Partial<AppDB[T]['value']>): Promise<void> {
    const records = await this.select(table, filters)
    const db = await this.init()
    
    for (const record of records) {
      await db.delete(table, record.id)
    }
  }

  // Export all data
  async exportAllData(userId: string): Promise<any> {
    return {
      exported_at: new Date().toISOString(),
      profiles: await this.select('profiles', { id: userId }),
      moods: await this.select('moods', { user_id: userId }),
      goals: await this.select('goals', { user_id: userId }),
      journal_entries: await this.select('journal_entries', { user_id: userId }),
      chat_messages: await this.select('chat_messages', { user_id: userId }),
    }
  }

  // Clear all user data
  async clearAllUserData(userId: string): Promise<void> {
    await Promise.all([
      this.deleteWhere('moods', { user_id: userId }),
      this.deleteWhere('goals', { user_id: userId }),
      this.deleteWhere('journal_entries', { user_id: userId }),
      this.deleteWhere('chat_messages', { user_id: userId }),
    ])
  }
}

export const localDB = new LocalDatabase()

// Auth management using localStorage
interface User {
  id: string
  email: string
  created_at: string
}

interface AuthSession {
  user: User
  expires_at: string
}

export class LocalAuth {
  private static SESSION_KEY = 'ai-companion-session'
  private static USERS_KEY = 'ai-companion-users'

  static getSession(): AuthSession | null {
    try {
      const sessionData = localStorage.getItem(this.SESSION_KEY)
      if (!sessionData) return null

      const session = JSON.parse(sessionData)
      
      // Check if session is expired
      if (new Date(session.expires_at) < new Date()) {
        this.clearSession()
        return null
      }

      return session
    } catch (error) {
      console.error('Error getting session:', error)
      this.clearSession()
      return null
    }
  }

  static async signIn(email: string, password: string): Promise<{ user: User | null; error: any }> {
    try {
      const users = this.getUsers()
      const user = users.find(u => u.email === email && u.password === password)

      if (!user) {
        return { user: null, error: { message: 'Invalid login credentials' } }
      }

      const session: AuthSession = {
        user: { id: user.id, email: user.email, created_at: user.created_at },
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
      }

      localStorage.setItem(this.SESSION_KEY, JSON.stringify(session))
      return { user: session.user, error: null }
    } catch (error) {
      console.error('Sign in error:', error)
      return { user: null, error: { message: 'An error occurred during sign in' } }
    }
  }

  static async signUp(email: string, password: string, fullName: string): Promise<{ user: User | null; error: any }> {
    try {
      const users = this.getUsers()
      
      if (users.find(u => u.email === email)) {
        return { user: null, error: { message: 'User already registered' } }
      }

      const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
      const newUser = {
        id: userId,
        email,
        password,
        full_name: fullName,
        created_at: new Date().toISOString()
      }

      users.push(newUser)
      localStorage.setItem(this.USERS_KEY, JSON.stringify(users))

      // Create profile in database
      await localDB.insert('profiles', {
        id: userId,
        email,
        full_name: fullName,
        updated_at: new Date().toISOString()
      })

      const user: User = { id: userId, email, created_at: newUser.created_at }
      return { user, error: null }
    } catch (error) {
      console.error('Sign up error:', error)
      return { user: null, error: { message: 'An error occurred during sign up' } }
    }
  }

  static signOut(): void {
    this.clearSession()
  }

  static clearSession(): void {
    localStorage.removeItem(this.SESSION_KEY)
  }

  private static getUsers(): any[] {
    try {
      const usersData = localStorage.getItem(this.USERS_KEY)
      return usersData ? JSON.parse(usersData) : []
    } catch (error) {
      console.error('Error getting users:', error)
      return []
    }
  }

  static async deleteAccount(userId: string): Promise<void> {
    try {
      // Remove from users list
      const users = this.getUsers()
      const filteredUsers = users.filter(u => u.id !== userId)
      localStorage.setItem(this.USERS_KEY, JSON.stringify(filteredUsers))

      // Clear all user data from database
      await localDB.clearAllUserData(userId)
      await localDB.delete('profiles', userId)

      // Clear session
      this.clearSession()
    } catch (error) {
      console.error('Error deleting account:', error)
      throw error
    }
  }
}