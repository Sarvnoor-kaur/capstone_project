<div align="center">

<!-- <img src="docs/screenshots/logo.png" alt="Mentovya logo" width="120"/> -->

# 🧠 Mentovya

### Emotion-Aware AI-Based Mental Wellness Support System for Students

**Understand Emotions. Identify Risks. Support Students.**

<p>
  <img src="https://img.shields.io/badge/React.js-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React.js"/>
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/FastAPI-AI_Service-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB"/>
  <img src="https://img.shields.io/badge/Gemini-LLM-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Gemini"/>
  <img src="https://img.shields.io/badge/XGBoost-ML-EC6B23?style=for-the-badge" alt="XGBoost"/>
</p>

</div>

---

## 📌 Table of Contents

- [About Mentovya](#-about-mentovya)
- [Screenshots](#-screenshots)
- [Problem Statement](#-problem-statement)
- [Objectives](#-project-objectives)
- [Key Features](#-key-features)
- [Technology Stack](#️-technology-stack)
- [System Architecture](#️-system-architecture)
- [AI and ML Methodology](#-ai-and-ml-methodology)
- [End-to-End Workflow](#-end-to-end-workflow)
- [Risk Classification and Routing](#-risk-classification-and-routing)
- [Wellness Modules](#-wellness-modules)
- [Project Structure](#-project-structure)
- [Installation and Setup](#️-installation-and-setup)
- [Environment Variables](#-environment-variables)
- [Running the Application](#️-running-the-application)
- [API Integration](#-api-integration)
- [Security and Privacy](#-security-and-privacy)
- [Limitations](#️-limitations)
- [Future Enhancements](#-future-enhancements)
- [Disclaimer](#️-disclaimer)
- [License](#-license)

---

## 🌱 About Mentovya

**Mentovya** is an AI-powered student mental wellness support platform that provides accessible, personalized and context-aware emotional support.

It combines **Natural Language Processing (NLP)**, **Machine Learning (ML)** and **Large Language Models (LLMs)** to understand emotional expressions, identify potential risk levels and generate supportive conversational responses.

| Component | Role |
|---|---|
| **GoEmotions–RoBERTa** | Emotion detection across 28 emotion categories |
| **ONNX Runtime** | Optimized inference of the emotion detection model |
| **XGBoost** | Risk classification into Low, Medium and High |
| **Google Gemini Flash** | Context-aware conversational response generation |
| **Socket.IO** | Real-time counselor escalation notifications |

Beyond conversation, Mentovya offers **mood tracking, private journaling, guided breathing, personalized wellness plans and curated resources**.

The platform follows a **human-in-the-loop** approach: high-risk interactions are escalated to a human counselor.

---

## 📸 Screenshots

> Screenshots will be added soon. Save images in `docs/screenshots/` and uncomment the matching lines below.

<table>
  <tr>
    <td align="center" width="50%">
      <!-- <img src="docs/screenshots/landing.png" alt="Landing page"/> -->
      <b>Landing Page</b>
    </td>
    <td align="center" width="50%">
      <!-- <img src="docs/screenshots/dashboard.png" alt="Dashboard"/> -->
      <b>Student Dashboard</b>
    </td>
  </tr>
  <tr>
    <td align="center">
      <!-- <img src="docs/screenshots/chat.png" alt="AI chat"/> -->
      <b>AI Chat Support</b>
    </td>
    <td align="center">
      <!-- <img src="docs/screenshots/mood-tracker.png" alt="Mood tracker"/> -->
      <b>Mood Tracker</b>
    </td>
  </tr>
  <tr>
    <td align="center">
      <!-- <img src="docs/screenshots/journal.png" alt="Journal"/> -->
      <b>Private Journal</b>
    </td>
    <td align="center">
      <!-- <img src="docs/screenshots/wellness-plan.png" alt="Wellness plan"/> -->
      <b>Wellness Plan</b>
    </td>
  </tr>
  <tr>
    <td align="center">
      <!-- <img src="docs/screenshots/breathing.png" alt="Breathing exercise"/> -->
      <b>Guided Breathing</b>
    </td>
    <td align="center">
      <!-- <img src="docs/screenshots/counselor-alert.png" alt="Counselor alert"/> -->
      <b>Counselor Escalation</b>
    </td>
  </tr>
</table>

---

## 🎯 Problem Statement

Students often face academic stress, anxiety, loneliness and other emotional difficulties, but timely support is hard to reach because of:

- Limited availability of institutional counseling services
- Hesitation in discussing personal emotional difficulties
- Lack of accessible first-level emotional support
- Difficulty recognizing early signs of emotional distress
- Limited awareness of self-care practices

Mentovya addresses these challenges through AI-assisted emotional understanding, risk-based routing and appropriate human intervention.

---

## 🎯 Project Objectives

- Identify emotional patterns in student messages using NLP
- Classify potential mental wellness risks using Machine Learning
- Generate personalized conversational support using Generative AI
- Facilitate human counselor intervention for high-risk interactions
- Encourage emotional awareness through mood tracking and journaling
- Promote self-care through guided wellness activities
- Support responsible AI use through safety screening and privacy-conscious data handling

---

## ✨ Key Features

<details>
<summary><b>🤖 AI-Powered Conversational Support</b></summary>
<br/>

- Emotion-aware conversational interactions
- Context-aware responses using Gemini Flash
- Streaming AI responses using Server-Sent Events (SSE)
- Personalized conversational assistance
- Emotion detection using GoEmotions–RoBERTa

</details>

<details>
<summary><b>📊 Intelligent Risk Classification</b></summary>
<br/>

- XGBoost-based risk prediction
- Three risk categories: Low, Medium and High
- Risk-based response routing
- Safety screening for sensitive interactions
- Human counselor escalation for high-risk cases

</details>

<details>
<summary><b>😊 Mood Tracking</b></summary>
<br/>

- Record daily moods
- Maintain mood history
- Encourage emotional awareness
- Reflect on changes in emotional patterns

</details>

<details>
<summary><b>📔 Private Journaling</b></summary>
<br/>

- Record personal thoughts and experiences
- Encourage emotional expression
- Maintain private journal entries

</details>

<details>
<summary><b>🌿 Personal Wellness Plan</b></summary>
<br/>

- Personalized self-care goals
- Daily wellness activities
- Goal completion tracking
- Flexible wellness planning

</details>

<details>
<summary><b>🫁 Guided Breathing Exercises</b></summary>
<br/>

- Guided breathing activities
- Structured relaxation exercises
- Basic stress-management practices

</details>

<details>
<summary><b>📚 Mental Health Resources</b></summary>
<br/>

- Curated educational resources
- Basic self-help guidance
- Mental wellness awareness

</details>

<details>
<summary><b>🚨 Real-Time Counselor Escalation</b></summary>
<br/>

- High-risk interaction escalation
- Real-time notifications using Socket.IO
- Human-in-the-loop intervention

</details>

<details>
<summary><b>🎨 User Experience</b></summary>
<br/>

- Responsive interface
- Dark and light theme
- Authentication and protected navigation
- Organized student wellness dashboard

</details>

---

## 🛠️ Technology Stack

| Category | Technology | Purpose |
|---|---|---|
| Frontend | React.js | User interface |
| Backend | Node.js, Express.js | API gateway and request handling |
| AI Service | Python, FastAPI | AI processing and safety screening |
| Database | MongoDB | Application data management |
| NLP | GoEmotions–RoBERTa | Emotion detection |
| Model Runtime | ONNX Runtime | Model inference |
| Machine Learning | XGBoost | Risk classification |
| Generative AI | Gemini Flash | Conversational response generation |
| Real-Time | Socket.IO | Counselor notifications |
| Streaming | Server-Sent Events | Progressive AI response delivery |

---

## 🏗️ System Architecture

Mentovya follows a multi-service architecture in which the frontend, backend gateway, AI service, ML models and database work together.

```mermaid
flowchart TB
    U["👤 Student"] --> FE["React.js Frontend"]
    FE --> API["Node.js / Express Backend Gateway"]
    API --> AUTH["Authentication & Request Handling"]
    AUTH --> AI["Python FastAPI AI Service"]
    AI --> SAFE["Safety Screening"]
    SAFE --> NLP["ONNX Runtime"]
    NLP --> EMO["GoEmotions-RoBERTa"]
    EMO --> ML["XGBoost Risk Classification"]
    ML --> ROUTE{"Risk-Based Routing"}

    ROUTE -->|Low Risk| GEM["Gemini Flash"]
    ROUTE -->|Medium Risk| GEM
    ROUTE -->|High Risk| ESC["Counselor Escalation"]

    GEM --> SSE["SSE Response Streaming"]
    ESC --> SOCKET["Socket.IO Notifications"]
    SOCKET --> COUNSELOR["👩‍⚕️ Human Counselor"]
    SSE --> FE

    API <--> DB[("MongoDB")]
    AI --> DB

    style U fill:#E8EAF6,stroke:#5C6BC0,color:#263238
    style FE fill:#E3F2FD,stroke:#2196F3,color:#263238
    style API fill:#E0F2F1,stroke:#009688,color:#263238
    style AI fill:#F3E5F5,stroke:#9C27B0,color:#263238
    style ROUTE fill:#FFF3E0,stroke:#FF9800,color:#263238
    style ESC fill:#FFEBEE,stroke:#E53935,color:#263238
    style DB fill:#E8F5E9,stroke:#43A047,color:#263238
```

### Architecture Components

| Component | Responsibility |
|---|---|
| Frontend | Student interaction and wellness dashboard |
| Node.js Gateway | Request handling and service coordination |
| Python FastAPI | AI processing and safety screening |
| ONNX Runtime | Efficient emotion model inference |
| GoEmotions–RoBERTa | Emotional category detection |
| XGBoost | Risk prediction |
| Gemini Flash | Conversational response generation |
| Socket.IO | Real-time escalation notifications |
| MongoDB | Persistent application data |

---

## 🧠 AI and ML Methodology

Mentovya combines NLP, traditional Machine Learning and Generative AI to understand incoming student messages.

### 1. Emotion Detection: GoEmotions–RoBERTa

A transformer-based NLP model that recognizes emotions in text across **28 emotion categories**.

1. Receive the student's message
2. Tokenize and preprocess the input
3. Pass the input through the emotion detection model
4. Generate emotion scores
5. Identify relevant emotional categories
6. Pass the extracted information to the next stage

### 2. ONNX Runtime

**ONNX** (Open Neural Network Exchange) is a standard format for representing machine learning models. In Mentovya, GoEmotions–RoBERTa is served through ONNX-based inference.

- Provides a standardized model representation
- Supports inference without the original training framework
- Enables optimized execution through compatible runtimes
- Makes it easy to integrate models into Python-based services

### 3. Risk Classification: XGBoost

**XGBoost** (Extreme Gradient Boosting) is an ensemble learning algorithm based on gradient-boosted decision trees. Mentovya uses it to classify interactions as **Low**, **Medium** or **High** risk. The prediction decides the next processing route.

### 4. Conversational AI: Gemini Flash

Google Gemini Flash generates natural language responses. It supports context-aware responses, natural language generation, conversational assistance and streaming through SSE. Risk-based routing and safety checks decide when AI-assisted responses are appropriate.

---

## 🔄 End-to-End Workflow

```mermaid
flowchart TD
    A(["Student Sends Message"]) --> B["Frontend Request"]
    B --> C["Node.js / Express Gateway"]
    C --> D["Python FastAPI Service"]

    D --> E["Safety Screening"]
    E --> F["Text Preprocessing"]
    F --> G["GoEmotions-RoBERTa via ONNX"]

    G --> H["Emotion Scores"]
    H --> I["Feature Processing"]
    I --> J["XGBoost Risk Prediction"]

    J --> K{"Risk Category"}

    K -->|Low| L["Gemini Flash"]
    K -->|Medium| M["Gemini Flash with Careful Routing"]
    K -->|High| N["Human Counselor Escalation"]

    L --> O["Generate AI Response"]
    M --> O

    O --> P["SSE Streaming"]
    P --> Q(["Response to Student"])

    N --> R["Socket.IO Notification"]
    R --> S["Counselor Receives Alert"]

    style A fill:#E3F2FD,stroke:#2196F3,color:#263238
    style K fill:#FFF3E0,stroke:#FF9800,color:#263238
    style N fill:#FFEBEE,stroke:#E53935,color:#263238
    style Q fill:#E8F5E9,stroke:#43A047,color:#263238
```

---

## 🚦 Risk Classification and Routing

Risk-based routing is one of Mentovya's core safety mechanisms. Instead of handling every message the same way, the system uses the predicted risk to choose the right handling route.

| Risk Level | System Behavior |
|---|---|
| 🟢 **Low** | Context-aware AI assistance |
| 🟡 **Medium** | Additional care and context-aware AI assistance |
| 🔴 **High** | Human counselor escalation |

### Human-in-the-Loop Mechanism

1. AI models analyze the incoming interaction
2. The system predicts the risk category
3. Safety mechanisms pick the appropriate handling route
4. High-risk interactions are escalated
5. Socket.IO delivers real-time notifications to counselors

```mermaid
flowchart TD
    A["Incoming Student Message"] --> B["Emotion Detection"]
    B --> C["XGBoost Classification"]
    C --> D{"Risk Level"}

    D -->|Low| E["Context-Aware AI Support"]
    D -->|Medium| F["Careful AI Support"]
    D -->|High| G["Escalation Workflow"]

    G --> H["Real-Time Notification"]
    H --> I["Human Counselor"]

    E --> J["Student Support"]
    F --> J

    style E fill:#E8F5E9,stroke:#43A047,color:#263238
    style F fill:#FFF8E1,stroke:#F9A825,color:#263238
    style G fill:#FFEBEE,stroke:#E53935,color:#263238
```

---

## 🌿 Wellness Modules

| Module | Description |
|---|---|
| 😊 Mood Tracking | Helps students record and reflect on daily emotional states |
| 📔 Private Journaling | A space to record personal thoughts and experiences |
| 🌿 Personal Wellness Plan | Personalized self-care goals and daily wellness activities |
| 🫁 Guided Breathing | Structured breathing and relaxation exercises |
| 📚 Mental Health Resources | Curated educational and self-help resources |

---

## 📂 Project Structure

> This is a logical layout. Replace the folder names with the actual repository structure.

```text
Mentovya/
├── Frontend/          # React.js application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── auth/
│   │   └── wellness modules/
├── Backend/           # Node.js / Express gateway
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   └── services/
├── AI-Service/        # Python FastAPI service
│   ├── emotion detection/
│   ├── ONNX inference/
│   ├── XGBoost classification/
│   └── safety screening/
├── docs/
│   └── screenshots/   # README screenshots
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

- Node.js and npm
- Python 3
- MongoDB (local) or MongoDB Atlas
- Git
- Google Gemini API access

### 1. Clone the repository

```bash
git clone https://github.com/Sarvnoor-kaur/capstone_project.git
cd capstone_project
```

### 2. Install frontend dependencies

```bash
cd <frontend-directory>
npm install
```

### 3. Install backend dependencies

```bash
cd <backend-directory>
npm install
```

### 4. Set up the Python environment

```bash
cd <ai-service-directory>
python -m venv venv
```

Activate the environment:

```bash
# Windows
venv\Scripts\activate

# Linux / macOS
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 5. Configure MongoDB

Set up MongoDB locally or create a MongoDB Atlas database, then add the connection string to the backend environment configuration.

### 6. Configure the Gemini API

Generate a Gemini API key and set it through environment variables.

> ⚠️ Never expose the API key in frontend code or public repositories.

---

## 🔐 Environment Variables

Create `.env` files in the respective service directories.

```env
# Database
MONGODB_URI=your_mongodb_connection_string

# Authentication
JWT_SECRET=your_jwt_secret

# Gemini
GEMINI_API_KEY=your_gemini_api_key

# Service Communication
AI_SERVICE_URL=your_fastapi_service_url
BACKEND_URL=your_backend_url

# Application
NODE_ENV=development
```

> These are illustrative names. Use the exact variable names from the actual application configuration, and add `.env` files to `.gitignore`.

---

## ▶️ Running the Application

Start each service from its own directory.

**Frontend**

```bash
npm run dev
```

**Node.js backend**

```bash
npm run dev
```

**Python FastAPI service**

```bash
uvicorn <module_name>:app --reload
```

> The module name and start commands must match the actual project configuration (for example, a Create React App frontend uses `npm start`). Make sure the frontend, backend gateway, AI service and MongoDB are all configured before testing the full workflow.

---

## 🔌 API Integration

Mentovya uses REST for communication between the frontend and backend, Socket.IO for real-time events and SSE for streaming responses.

| API Category | Responsibility |
|---|---|
| Authentication | User authentication and account access |
| Chat | Conversational interactions |
| AI Processing | Emotion detection and risk assessment |
| Wellness | Mood, journal and wellness activities |
| Counselor | Escalation and notification workflows |

> Document the exact routes, HTTP methods, request parameters and response formats from the implemented backend route definitions.

---

## 🔒 Security and Privacy

Mentovya emphasizes responsible handling of sensitive student information.

- Protected application access and authentication
- Secure management of API keys and secrets
- Environment-based configuration
- Privacy-conscious data handling
- Safety screening of sensitive messages
- Risk-based routing
- Human counselor intervention for high-risk cases

Sensitive user information should never be exposed through public logs, source code or unsecured API responses.

---

## ⚠️ Limitations

- Emotion detection may not fully understand sarcasm, ambiguity or complex emotional expressions
- Risk classification depends on the quality and representativeness of the training data
- Generative AI responses may occasionally be inaccurate or inappropriate
- Multilingual emotional expressions may not be handled equally well
- Counselor intervention depends on availability and notification delivery
- AI predictions cannot replace professional psychological assessment

---

## 🚀 Future Enhancements

- [ ] Enhanced emotion detection accuracy
- [ ] Improved risk classification performance
- [ ] Multilingual conversational support
- [ ] Stronger privacy and security mechanisms
- [ ] Improved application scalability
- [ ] More personalized wellness recommendations
- [ ] Enhanced counselor coordination
- [ ] Extensive real-world evaluation with student users

---

## ⚖️ Disclaimer

Mentovya is an AI-assisted student mental wellness support platform developed for educational and supportive purposes.

It is **not** designed to diagnose, treat or prevent mental health conditions. AI-generated responses and risk predictions should not be considered professional medical or psychological assessments.

The platform aims to complement institutional counseling services and does not replace qualified mental health professionals. Students experiencing serious emotional distress should seek support from qualified professionals or appropriate emergency services.

---

## 📄 License

No open-source license has been specified yet. All rights remain with the project owners unless a license is added to the repository.

---

<div align="center">

**Mentovya: Making Student Mental Wellness Support More Accessible.**

</div>
