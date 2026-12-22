import type { DemoScenario } from "./types";

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "road-accident",
    title: "Road Accident",
    description:
      "Vehicle collision near Zero Mile, Nagpur, with reported injuries.",
    language: "en-IN",
    messages: [
      {
        speaker: "operator",
        text: "Rakshak emergency assistance. Please tell me what happened.",
        delay: 500,
      },
      {
        speaker: "caller",
        text: "There has been a road accident near Zero Mile Square, Nagpur.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "Can you tell me how many people are affected?",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "Three people are affected. Two of them are injured.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "Are any of the injured people unconscious?",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "Yes, one person is unconscious and there is heavy bleeding.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "Please confirm your exact location and your name.",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "My name is Rahul Sharma.",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "The accident happened near Zero Mile Square, Nagpur.",
        delay: 1800,
      },
      {
        speaker: "operator",
        text: "Thank you. I am recording the incident details for review.",
        delay: 1800,
      },
    ],
  },
  {
    id: "commercial-fire",
    title: "Commercial Building Fire",
    description:
      "Fire and smoke reported at a commercial building in Sitabuldi.",
    language: "en-IN",
    messages: [
      {
        speaker: "operator",
        text: "Rakshak emergency assistance. What is your emergency?",
        delay: 500,
      },
      {
        speaker: "caller",
        text: "There is a fire inside a commercial building near Sitabuldi Main Road, Nagpur.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "Is anyone still inside the building?",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "Five people are affected. There is heavy smoke and two people are trapped.",
        delay: 2400,
      },
      {
        speaker: "operator",
        text: "Can you confirm your name and the incident location?",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "My name is Priya Deshmukh.",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "The fire is near Sitabuldi Main Road, Nagpur.",
        delay: 1800,
      },
      {
        speaker: "operator",
        text: "The incident details have been recorded for operator review.",
        delay: 1800,
      },
    ],
  },
  {
    id: "medical-emergency",
    title: "Medical Emergency",
    description:
      "A person experiencing chest pain and breathing difficulty.",
    language: "en-IN",
    messages: [
      {
        speaker: "operator",
        text: "Rakshak emergency assistance. How can I help you?",
        delay: 500,
      },
      {
        speaker: "caller",
        text: "My father is experiencing severe chest pain and breathing difficulty.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "Where is the medical emergency?",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "We are at Laxmi Nagar Square, Nagpur.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "How many people are affected?",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "One person is affected. He is now unconscious.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "Please tell me your name.",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "My name is Amit Patil.",
        delay: 1800,
      },
      {
        speaker: "operator",
        text: "I have recorded the information for urgent operator review.",
        delay: 1800,
      },
    ],
  },
  {
    id: "marathi-accident",
    title: "Marathi Emergency Conversation",
    description:
      "Demonstrates Marathi transcription and multilingual analysis.",
    language: "mr-IN",
    messages: [
      {
        speaker: "operator",
        text: "नमस्कार, रक्षक आपत्कालीन सहायता. काय झाले आहे?",
        delay: 500,
      },
      {
        speaker: "caller",
        text: "नागपूरमध्ये झिरो माईल चौकात अपघात झाला आहे.",
        delay: 2400,
      },
      {
        speaker: "operator",
        text: "किती लोक जखमी झाले आहेत?",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "दोन लोक जखमी झाले आहेत. एक व्यक्ती बेशुद्ध आहे.",
        delay: 2400,
      },
      {
        speaker: "operator",
        text: "कृपया अपघाताचे ठिकाण पुन्हा सांगा.",
        delay: 1800,
      },
      {
        speaker: "caller",
        text: "झिरो माईल चौक, नागपूर.",
        delay: 2200,
      },
      {
        speaker: "operator",
        text: "आपण दिलेली माहिती नोंदवली आहे.",
        delay: 1800,
      },
    ],
  },
];

export function getDemoScenario(
  id: string
): DemoScenario | undefined {
  return DEMO_SCENARIOS.find(
    (scenario) => scenario.id === id
  );
}