import type {
  IncidentAnalysis,
  IncidentCategory,
  Priority,
  TranscriptMessage,
} from "./types";

const CATEGORY_RULES: {
  category: IncidentCategory;
  keywords: string[];
}[] = [
  {
    category: "Building Collapse",
    keywords: [
      "building collapse",
      "building collapsed",
      "structural collapse",
      "under debris",
      "इमारत कोसळली",
      "इमारत गिर गई",
    ],
  },
  {
    category: "Gas Leakage",
    keywords: [
      "gas leak",
      "gas leakage",
      "smell of gas",
      "lpg leak",
      "गैस लीक",
      "गॅस गळती",
    ],
  },
  {
    category: "Fire",
    keywords: [
      "fire",
      "burning",
      "flames",
      "smoke",
      "आग",
      "धूर",
      "धुआं",
    ],
  },
  {
    category: "Road Accident",
    keywords: [
      "accident",
      "collision",
      "vehicle crash",
      "car crash",
      "bike crash",
      "truck hit",
      "road accident",
      "अपघात",
      "दुर्घटना",
      "एक्सीडेंट",
    ],
  },
  {
    category: "Medical Emergency",
    keywords: [
      "heart attack",
      "chest pain",
      "unconscious",
      "breathing difficulty",
      "not breathing",
      "stroke",
      "seizure",
      "medical emergency",
      "बेहोश",
      "बेशुद्ध",
      "हृदयविकार",
    ],
  },
  {
    category: "Crime / Assault",
    keywords: [
      "robbery",
      "assault",
      "attack",
      "theft",
      "violence",
      "threat",
      "चोरी",
      "मारपीट",
      "मारहाण",
      "हल्ला",
    ],
  },
  {
    category: "Natural Disaster",
    keywords: [
      "flood",
      "earthquake",
      "landslide",
      "cyclone",
      "बाढ़",
      "पूर",
      "भूकंप",
    ],
  },
];

const DISPATCH_RULES: Record<IncidentCategory, string[]> = {
  "Road Accident": ["Ambulance", "Traffic Police"],
  "Medical Emergency": ["Ambulance"],
  Fire: ["Fire and Rescue", "Ambulance"],
  "Crime / Assault": ["Police"],
  "Building Collapse": [
    "Fire and Rescue",
    "Ambulance",
    "Police",
  ],
  "Gas Leakage": ["Fire and Rescue", "Police"],
  "Natural Disaster": ["Disaster Response", "Rescue Services"],
  Other: ["Operator assessment required"],
  Unknown: ["Operator assessment required"],
};

const CRITICAL_KEYWORDS = [
  "not breathing",
  "unconscious",
  "severe bleeding",
  "heavy bleeding",
  "people trapped",
  "person trapped",
  "heart attack",
  "building collapsed",
  "life threatening",
  "बेशुद्ध",
  "बेहोश",
  "सांस नहीं",
];

const HIGH_KEYWORDS = [
  "injured",
  "injury",
  "bleeding",
  "fire",
  "accident",
  "assault",
  "gas leak",
  "जखमी",
  "घायल",
  "आग",
  "अपघात",
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  एक: 1,
  दो: 2,
  दोन: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाच: 5,
};

export function getEmptyAnalysis(): IncidentAnalysis {
  return {
    category: "Unknown",
    priority: "MEDIUM",
    summary: "",
    reportedLocation: "",
    locationConfirmed: false,
    callerName: null,
    peopleAffected: null,
    injuriesReported: null,
    immediateRisks: [],
    dispatchSuggestion: [],
    followUpQuestions: [],
    missingInformation: [],
    analysisSource: "RULE_BASED",
  };
}

export function transcriptToText(
  messages: TranscriptMessage[]
): string {
  return messages
    .filter((message) => message.isFinal)
    .map(
      (message) =>
        `${message.speaker === "caller" ? "Caller" : "Operator"}: ${message.text}`
    )
    .join("\n");
}

function detectCategory(text: string): IncidentCategory {
  const normalized = text.toLowerCase();

  for (const rule of CATEGORY_RULES) {
    if (
      rule.keywords.some((keyword) =>
        normalized.includes(keyword)
      )
    ) {
      return rule.category;
    }
  }

  return "Unknown";
}

function detectPriority(
  text: string,
  category: IncidentCategory
): Priority {
  const normalized = text.toLowerCase();

  if (
    CRITICAL_KEYWORDS.some((keyword) =>
      normalized.includes(keyword)
    )
  ) {
    return "CRITICAL";
  }

  if (
    HIGH_KEYWORDS.some((keyword) =>
      normalized.includes(keyword)
    )
  ) {
    return "HIGH";
  }

  if (category === "Building Collapse") {
    return "CRITICAL";
  }

  if (category === "Gas Leakage") {
    return "HIGH";
  }

  return "MEDIUM";
}

function extractLocation(
  messages: TranscriptMessage[]
): string {
  const patterns = [
    /(?:incident|accident|fire|collision)\s+(?:is\s+|happened\s+|occurred\s+)?(?:at|near|outside|opposite)\s+([^.!?\n]+)/i,

    /(?:i am|i'm|we are|we're|it is|it's)\s+(?:at|near|outside|opposite)\s+([^.!?\n]+)/i,

    /(?:location is|address is|located at|happened near|happened at)\s+([^.!?\n]+)/i,

    /(?:near|opposite|outside|in front of|next to|behind)\s+([^.!?\n]+)/i,

    /([^.!?\n]{3,100}(?:चौक|रोड|नगर|रस्ता|मार्ग|परिसर|चौकात|जवळ))/u,
  ];

  const callerMessages = messages.filter(
    (message) =>
      message.speaker === "caller" && message.isFinal
  );

  for (const message of [...callerMessages].reverse()) {
    for (const pattern of patterns) {
      const match = message.text.match(pattern);

      if (match?.[1]) {
        return match[1]
          .replace(
            /\s+(?:and|where|there is|there are|please|because)\b.*$/i,
            ""
          )
          .trim()
          .slice(0, 180);
      }
    }
  }

  return "";
}

function extractPeopleAffected(
  text: string
): number | null {
  const match = text.match(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:people|persons|person|passengers|workers|children|individuals|victims)\b/i
  );

  if (!match) return null;

  const value = match[1].toLowerCase();

  return /^\d+$/.test(value)
    ? Number(value)
    : NUMBER_WORDS[value] ?? null;
}

function extractCallerName(text: string): string | null {
  const match = text.match(
    /(?:my name is|this is)\s+([a-z]+(?:\s+[a-z]+){0,2})(?=[,.!?]|$)/i
  );

  return match?.[1]?.trim() ?? null;
}

function detectInjuries(text: string): boolean | null {
  const normalized = text.toLowerCase();

  if (
    /\b(no one is injured|nobody is injured|no injuries|not injured)\b/i.test(
      normalized
    )
  ) {
    return null;
  }

  if (
    [
      "injured",
      "bleeding",
      "unconscious",
      "broken leg",
      "broken arm",
      "जखमी",
      "घायल",
      "बेशुद्ध",
      "बेहोश",
    ].some((word) => normalized.includes(word))
  ) {
    return true;
  }

  return null;
}

function detectRisks(text: string): string[] {
  const normalized = text.toLowerCase();
  const risks: string[] = [];

  const rules = [
    {
      keywords: ["bleeding", "रक्त"],
      risk: "Possible bleeding reported",
    },
    {
      keywords: ["unconscious", "बेहोश", "बेशुद्ध"],
      risk: "Possible unconscious person",
    },
    {
      keywords: ["not breathing"],
      risk: "Possible breathing emergency",
    },
    {
      keywords: ["trapped", "under debris", "अडकले"],
      risk: "Possible trapped individuals",
    },
    {
      keywords: ["smoke", "flames", "fire", "आग"],
      risk: "Possible fire or smoke hazard",
    },
    {
      keywords: ["gas leak", "smell of gas"],
      risk: "Possible hazardous gas exposure",
    },
    {
      keywords: ["traffic blocked", "road blocked"],
      risk: "Possible traffic obstruction",
    },
  ];

  for (const rule of rules) {
    if (
      rule.keywords.some((keyword) =>
        normalized.includes(keyword)
      )
    ) {
      risks.push(rule.risk);
    }
  }

  return risks;
}

export function getDispatchSuggestion(
  category: IncidentCategory,
  injuriesReported: boolean | null = null
): string[] {
  const services = [...DISPATCH_RULES[category]];

  if (
    injuriesReported === true &&
    !services.includes("Ambulance")
  ) {
    services.push("Ambulance");
  }

  return services;
}

export function analyzeTranscript(
  messages: TranscriptMessage[]
): IncidentAnalysis {
  const callerMessages = messages.filter(
    (message) =>
      message.speaker === "caller" &&
      message.isFinal &&
      message.text.trim()
  );

  if (!callerMessages.length) {
    return getEmptyAnalysis();
  }

  const text = callerMessages
    .map((message) => message.text)
    .join(" ");

  const category = detectCategory(text);
  const priority = detectPriority(text, category);
  const reportedLocation = extractLocation(messages);
  const peopleAffected = extractPeopleAffected(text);
  const callerName = extractCallerName(text);
  const injuriesReported = detectInjuries(text);
  const immediateRisks = detectRisks(text);

  const missingInformation: string[] = [];
  const followUpQuestions: string[] = [];

  if (!reportedLocation) {
    missingInformation.push("Incident location");
    followUpQuestions.push(
      "What is the exact location or nearest landmark?"
    );
  } else {
    followUpQuestions.push(
      "Can you confirm the reported incident location?"
    );
  }

  if (peopleAffected === null) {
    missingInformation.push("Number of people affected");
    followUpQuestions.push(
      "How many people are affected?"
    );
  }

  if (injuriesReported === null) {
    missingInformation.push("Injury status");
    followUpQuestions.push(
      "Is anyone injured or in immediate danger?"
    );
  }

  if (!callerName) {
    missingInformation.push("Caller name");
    followUpQuestions.push("May I know your name?");
  }

  if (category === "Fire") {
    followUpQuestions.push(
      "Is anyone trapped inside the affected building?"
    );
  }

  if (category === "Road Accident") {
    followUpQuestions.push(
      "Are any occupants trapped inside the vehicles?"
    );
  }

  if (category === "Unknown") {
    missingInformation.push("Incident category");
    followUpQuestions.unshift(
      "Can you describe exactly what happened?"
    );
  }

  const summary = callerMessages
    .map((message) => message.text.trim())
    .join(" ")
    .slice(0, 600);

  return {
    category,
    priority,
    summary,
    reportedLocation,
    locationConfirmed: false,
    callerName,
    peopleAffected,
    injuriesReported,
    immediateRisks,
    dispatchSuggestion: getDispatchSuggestion(
      category,
      injuriesReported
    ),
    followUpQuestions: [...new Set(followUpQuestions)],
    missingInformation,
    analysisSource: "RULE_BASED",
  };
}