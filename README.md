# HLD Designer

A collaborative High-Level Design (HLD) canvas application with AI-powered insights for system design interviews and architecture planning.

## Interview practice

Choose a topic in **Interview** and work on the main canvas. The assistant opens in **Practice** mode, and **Save** keeps the design with your other saved designs. An LLM key is only required for AI-assisted conversation.

## Features

- 🎨 **Interactive Canvas**: Build system diagrams with component cards, sticky notes, and connectors
- 🔐 **Firebase Authentication**: Secure user authentication and authorization
- 💾 **Cloud Storage**: Save and manage multiple design projects in Firebase Firestore
- 🤖 **AI-Powered Insights**: Get real-time feedback on your designs using your own LLM API key
- 🔑 **User-Owned API Keys**: Add an LLM API key in Settings to use AI features
- 📚 **System Design Topics**: Organized topics covering requirements, architecture, scaling, data, APIs, security, and monitoring
- 🔍 **Smart Questions**: Pre-defined questions for each topic to guide your design process
- 💡 **Interactive Interview Mode**: Ask questions and get expert-level insights on your current design

## Technology Stack

- **Frontend**: React 18 + TypeScript
- **State Management**: Zustand
- **Canvas**: Konva + React Konva
- **Styling**: Tailwind CSS
- **Backend**: Firebase (Auth + Firestore)
- **AI Integration**: OpenAI Chat Completions API
- **Build Tool**: Vite
- **Routing**: React Router

## Project Structure

```
src/
├── components/
│   ├── auth/              # Authentication components
│   │   ├── LoginForm.tsx
│   │   └── RegisterForm.tsx
│   ├── canvas/            # Canvas drawing components
│   │   ├── Canvas.tsx
│   │   └── Toolbar.tsx
│   ├── design/            # Design management
│   │   └── DesignsList.tsx
│   ├── chat/              # Practice and interview assistant
│   │   └── ChatPanel.tsx
│   ├── layout/            # Layout components
│   │   └── Header.tsx
│   └── topics/            # System design topics
│       └── TopicsList.tsx
├── config/
│   └── firebase.ts        # Firebase configuration
├── data/
│   └── systemDesignTopics.ts  # System design topics data
├── pages/
│   ├── AuthPage.tsx       # Authentication page
│   └── DesignerPage.tsx   # Main designer page
├── services/
│   ├── authService.ts     # Authentication service
│   ├── designService.ts   # Design persistence service
│   ├── chatService.ts     # Saved design conversations
│   └── designAssistant.ts # Design review and interview requests
├── store/
│   ├── authStore.ts       # Auth state management
│   ├── canvasStore.ts     # Canvas state management
│   └── designStore.ts     # Design state management
├── types/
│   └── index.ts           # TypeScript type definitions
├── App.tsx                # Main app component
├── main.tsx               # Entry point
└── index.css              # Global styles
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Firebase

1. Create a Firebase project at [https://console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication (Email/Password)
3. Create a Firestore database
4. Add security rules to Firestore:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /designs/{designId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
    }
  }
}
```

5. Copy your Firebase configuration

### 3. Environment Variables

Create a `.env` file in the root directory:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

```


### 4. Run Development Server

```bash
npm run dev
```

### 5. Build for Production

```bash
npm run build
```

## Usage Guide

### User Registration

1. Click "Create Account" on the login page
2. Fill in your details:
   - Display Name
   - Email Address
   - Password
3. To use the AI assistant, add your OpenAI API key in Settings

### Creating a Design

1. Sign in and choose a component from the palette or click **Note** to start typing.
2. Drag an item to move it, or drag empty space to pan.
3. Click **Save** to save the design.

### Drawing Tools

- Double-click or double-tap an item to edit its text.
- Double-click a sticky note to edit its title or text. Drag its bottom-right handle to make more room.
- Ctrl-drag or Command-drag between components to connect them.
- Double-click or double-tap an arrow to add or edit its label. Clear the text to remove the label.
- Select an item and click **Delete** or press Delete to remove it.

### Using the AI Assistant

1. Add your OpenAI API key in **Workspace → Settings**. Choose GPT-5.4 mini for everyday coaching or GPT-5.4 for deeper reviews.
2. Open the assistant or pick a topic from the left panel. In **Practice**, click **Review design** for a score out of 10, feedback on the current canvas, and a follow-up question.
3. Switch to **Interview** to continue the topic with one follow-up at a time. Use **Evaluate interview** for a debrief grounded in your answers. Practice and Interview share the topic’s conversation, which is saved with the design.

Long conversations keep the full transcript visible. The assistant uses a saved summary of older turns, recent messages, and the current board to continue the session.

### Managing Designs

- Click "My Designs" to view all saved designs
- Click on a design to load it
- Delete unwanted designs with the trash icon
- Create new designs with the "+" button

## System Design Topics

The application covers these essential topics:

1. **Requirements Gathering**: Functional and non-functional requirements
2. **System Architecture**: High-level design and component architecture
3. **Scalability & Performance**: Scaling strategies and optimization
4. **Data Management**: Database design and data flow
5. **API Design**: API endpoints and protocols
6. **Security & Privacy**: Authentication, authorization, and data protection
7. **Monitoring & Observability**: Logging, metrics, and alerting

## Contributing

This is a production-ready application. To contribute:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this for personal or commercial projects.
