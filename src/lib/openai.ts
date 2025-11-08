const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY

if (!OPENAI_API_KEY) {
  console.warn('OpenAI API key not found. AI features will be disabled.')
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export async function callOpenAI(messages: ChatMessage[]): Promise<string> {
  if (!OPENAI_API_KEY) {
    return "I'm sorry, but AI features are currently unavailable. Please configure your OpenAI API key."
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages,
        max_tokens: 500,
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`)
    }

    const data = await response.json()
    return data.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response."
  } catch (error) {
    console.error('OpenAI API error:', error)
    return "I'm experiencing technical difficulties. Please try again later."
  }
}

export async function analyzeSentiment(text: string): Promise<{ sentiment: string; score: number }> {
  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: 'Analyze the sentiment of the following text. Respond with a JSON object containing "sentiment" (positive, negative, or neutral) and "score" (a number between -1 and 1, where -1 is very negative, 0 is neutral, and 1 is very positive).'
    },
    {
      role: 'user',
      content: text
    }
  ]

  try {
    const response = await callOpenAI(messages)
    const parsed = JSON.parse(response)
    return {
      sentiment: parsed.sentiment || 'neutral',
      score: parsed.score || 0
    }
  } catch (error) {
    console.error('Sentiment analysis error:', error)
    return { sentiment: 'neutral', score: 0 }
  }
}

export async function generateAIInsights(journalEntry: string): Promise<{ summary: string; insights: string }> {
  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: 'You are an empathetic AI companion. Analyze this journal entry and provide a brief summary and helpful insights. Respond with a JSON object containing "summary" and "insights" fields.'
    },
    {
      role: 'user',
      content: journalEntry
    }
  ]

  try {
    const response = await callOpenAI(messages)
    const parsed = JSON.parse(response)
    return {
      summary: parsed.summary || 'Journal entry recorded.',
      insights: parsed.insights || 'Thank you for sharing your thoughts.'
    }
  } catch (error) {
    console.error('AI insights error:', error)
    return {
      summary: 'Journal entry recorded.',
      insights: 'Thank you for sharing your thoughts.'
    }
  }
}