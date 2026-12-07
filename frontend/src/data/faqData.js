export const FAQ_SECTIONS = [
  {
    id: "about-mentovya",
    title: "About Mentovya",
    items: [
      {
        id: "what-is-mentovya",
        question: "What is Mentovya?",
        segments: [
          {
            type: "text",
            text: "Mentovya is a student wellbeing support platform. It offers an AI-supported chat experience and, where available, ways to explore wellness resources or request support from a counselor.",
          },
        ],
      },
      {
        id: "is-mentovya-therapist-or-doctor",
        question: "Is Mentovya a therapist or doctor?",
        segments: [
          {
            type: "text",
            text: "No. Mentovya can offer supportive conversation and general wellbeing information, but it does not provide therapy, medical care, or a diagnosis. For personal medical advice, speak with a qualified professional.",
          },
        ],
      },
      {
        id: "can-use-for-emergencies",
        question: "Can I use Mentovya for emergencies?",
        segments: [
          {
            type: "text",
            text: "No. Mentovya is not an emergency service and does not guarantee that a person is monitoring your chat in real time.",
          },
        ],
      },
    ],
  },
  {
    id: "ai-and-privacy",
    title: "AI and privacy",
    items: [
      {
        id: "how-ai-responds",
        question: "How does the AI respond to my message?",
        segments: [
          {
            type: "text",
            text: "When you use AI chat, the app processes your message to assess the support needed and generate a reply. AI responses can misunderstand context or be incorrect, so use your own judgment and contact a counselor or qualified professional for personal support.",
          },
        ],
      },
      {
        id: "is-ai-chat-optional",
        question: "Is AI chat optional?",
        segments: [
          {
            type: "text",
            text: "AI chat requires AI interaction consent. Review the ",
          },
          {
            type: "internalLink",
            label: "consent information",
            to: "/consent",
          },
          {
            type: "text",
            text: " before using it. Without that consent, AI chat may not be available.",
          },
        ],
      },
      {
        id: "who-can-see-conversations",
        question: "Who can see my conversations?",
        segments: [
          {
            type: "text",
            text: "The app’s data handling is explained in its ",
          },
          {
            type: "internalLink",
            label: "Privacy information",
            to: "/privacy",
          },
          {
            type: "text",
            text: " and ",
          },
          {
            type: "internalLink",
            label: "AI interaction consent",
            to: "/consent",
          },
          {
            type: "text",
            text: ". Messages you send in AI chat are sent to an AI service to generate replies, and your chat history is kept in this browser. Review those details before sharing sensitive information.",
          },
        ],
      },
    ],
  },
  {
    id: "assessments",
    title: "Assessments",
    items: [
      {
        id: "what-are-gad7-phq9",
        question: "What are GAD-7 and PHQ-9?",
        segments: [
          {
            type: "text",
            text: "They are optional questionnaires that can help you reflect on anxiety- or depression-related symptoms. They are not a diagnosis and do not replace professional assessment. ",
          },
          {
            type: "externalLink",
            label: "Learn more about how PHQ-9 fits into clinical assessment",
            href: "https://www.england.nhs.uk/wp-content/uploads/2018/06/nhs-talking-therapies-manual-v8.pdf#page=118",
          },
          {
            type: "text",
            text: ".",
          },
        ],
      },
      {
        id: "do-i-have-to-complete-assessment",
        question: "Do I have to complete an assessment?",
        segments: [
          {
            type: "text",
            text: "No. GAD-7 and PHQ-9 should only be presented when enabled and after you ",
          },
          {
            type: "internalLink",
            label: "consent",
            to: "/consent",
          },
          {
            type: "text",
            text: ". You can continue without completing an optional questionnaire.",
          },
        ],
      },
    ],
  },
  {
    id: "counseling-and-urgent-support",
    title: "Counseling and urgent support",
    items: [
      {
        id: "how-to-request-counselor-support",
        question: "How can I request counselor support?",
        segments: [
          {
            type: "text",
            text: "Open the app’s ",
          },
          {
            type: "internalLink",
            label: "counseling or support area",
            to: "/support",
          },
          {
            type: "text",
            text: " and follow the options shown there. Available request types and appointment times depend on what the project has enabled.",
          },
        ],
      },
      {
        id: "how-quickly-will-counselor-respond",
        question: "How quickly will a counselor respond?",
        segments: [
          {
            type: "text",
            text: "Response times can vary. ",
          },
          {
            type: "internalLink",
            label: "Check your request’s status",
            to: "/support",
          },
          {
            type: "text",
            text: " in the app. If you need immediate help, contact a trusted person or a local emergency service instead of waiting for an app response.",
          },
        ],
      },
      {
        id: "what-to-do-immediate-danger",
        question: "What should I do if I am in immediate danger?",
        segments: [
          {
            type: "text",
            text: "Contact emergency services now or go to the nearest emergency department. In India, call 112, the Government of India’s nationwide emergency number. If you are elsewhere, use your local emergency number. ",
          },
          {
            type: "externalLink",
            label: "India’s Ministry of Home Affairs: ERSS 112",
            href: "https://www.mha.gov.in/emergency-response-support-system-erss",
          },
          {
            type: "text",
            text: ".",
          },
        ],
      },
    ],
  },
];

export const getFaqPlainText = (segments) =>
  segments
    .map((segment) => (segment.type === "text" ? segment.text : segment.label))
    .join("");
