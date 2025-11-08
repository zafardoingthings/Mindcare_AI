# MindCare AI - Mental Health Companion for Early Screening and Support

A comprehensive web application that provides AI-powered mental health screening, early intervention, and personalized emotional support through intelligent insights and therapeutic guidance.

## Features

### 🔐 Authentication
- Secure email/password authentication with local storage
- Automatic profile creation and management

### 📊 Dashboard
- Welcome message with personalized greeting
- Current mood status and task summaries
- Quick action buttons for all main features
- Recent activity overview

### 💬 AI Companion Chat
- Real-time chat interface with GPT-powered therapeutic responses
- Context-aware conversations using user's mood and goal data
- Mental health screening, emotional support, and personalized therapeutic guidance
- Chat history persistence

### 📈 Mood Tracking
- Daily mood logging with 10-point scale
- Visual mood selection with emojis
- Optional notes for detailed tracking
- 7-day mood history with trends
- AI sentiment analysis for early warning detection

### 🎯 Productivity Goals
- Create, edit, and delete personal goals
- Task completion tracking
- Visual progress indicators
- Separate views for pending and completed goals

### 📓 Journaling
- Daily reflection and thought logging
- AI-powered therapeutic summary generation
- Mental health insights and therapeutic advice from AI
- Sentiment analysis of journal entries
- Historical journal entry viewing

### 📊 Insights & Analytics
- Mental health trend visualization with interactive charts
- Goal completion rate tracking
- Activity summaries and statistics
- Personalized mental health insights and early screening alerts
- Multiple time range views (7d, 30d, 90d)

### ⚙️ Settings
- Profile management
- Data export functionality (JSON format)
- Clear all data option
- Account deletion
- Notification preferences (UI ready)

## Technology Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS
- **Backend**: Local Storage (IndexedDB + localStorage)
- **AI Integration**: OpenAI GPT-3.5-turbo API
- **Charts**: Recharts for data visualization
- **Routing**: React Router DOM
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **Build Tool**: Vite

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- OpenAI API account

### Environment Variables
Create a `.env` file in the root directory:

```env
VITE_OPENAI_API_KEY=your_openai_api_key
```

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables

4. Start the development server:
   ```bash
   npm run dev
   ```

## Data Storage

The application uses local browser storage with the following data structures:
- `profiles` - User profile information
- `moods` - Daily mood tracking entries for mental health monitoring
- `goals` - User wellness and productivity goals
- `journal_entries` - Daily journal entries with AI therapeutic insights
- `chat_messages` - AI companion chat history

All data is stored locally in the user's browser for maximum privacy.

## AI Features

### Chat Companion
- Contextual therapeutic responses based on user's mental health data
- Early screening for mental health concerns
- Personalized therapeutic guidance and coping strategies

### Journal Insights
- Automatic therapeutic summarization of journal entries
- Mental health insights and therapeutic advice generation
- Sentiment analysis for early warning detection

### Mood Analysis
- Advanced sentiment analysis of mood patterns
- Early detection of concerning mental health trends
- Pattern recognition for intervention recommendations

## Design System

The application features a modern teal and blue-themed design with:
- Gradient backgrounds and interactive elements
- Responsive design for all screen sizes
- Smooth animations and micro-interactions
- Apple-inspired attention to detail
- Consistent 8px spacing system
- Comprehensive color palette with multiple shades

## Security Features

- Local data storage for maximum privacy
- No external data transmission except AI API calls
- Secure API key management
- Data export and deletion capabilities
- Complete user data control

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License."# Mindcare_AI" 
