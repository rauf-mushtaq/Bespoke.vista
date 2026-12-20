// JSON schemas for Claude's structured outputs. Every object lists all of its
// properties as required and sets additionalProperties: false, as structured
// outputs expect. Unknown values come back as empty strings or empty arrays.

const str = { type: "string" };
const strList = { type: "array", items: str };

function obj(properties) {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

export const PROFILE_SCHEMA = obj({
  name: str,
  headline: str,
  location: str,
  email: str,
  phone: str,
  links: strList,
  summary: str,
  years_experience: str,
  sectors: strList,
  experience: {
    type: "array",
    items: obj({ title: str, organisation: str, location: str, start: str, end: str, highlights: strList }),
  },
  education: { type: "array", items: obj({ qualification: str, institution: str, year: str }) },
  skills: strList,
  certifications: strList,
  languages: strList,
  achievements: strList,
  coach_observations: strList,
  missing_information: strList,
  source_notes: strList,
});

export const CHALLENGE_SCHEMA = obj({
  reflection: str,
  questions: {
    type: "array",
    items: obj({ id: str, theme: str, question: str, why: str }),
  },
});

export const PATH_TYPES = [
  "same_track",
  "step_up",
  "career_pivot",
  "freelance",
  "business",
  "emerging_niche",
];

export const REPORT_SCHEMA = obj({
  snapshot: str,
  alignment: obj({
    score: { type: "integer" },
    summary: str,
    areas: {
      type: "array",
      items: obj({ area: str, status: { type: "string", enum: ["aligned", "tension", "conflict", "unclear"] }, comment: str }),
    },
    tensions: { type: "array", items: obj({ between: str, explanation: str, question: str }) },
  }),
  strengths: strList,
  blind_spots: strList,
  paths: {
    type: "array",
    items: obj({
      id: str,
      title: str,
      type: { type: "string", enum: PATH_TYPES },
      summary: str,
      why_fit: str,
      alignment_note: str,
      fit_score: { type: "integer" },
      roles: strList,
      search_keywords: str,
      salary_range: str,
      demand: str,
      time_to_transition: str,
      gaps_to_close: strList,
      first_steps: strList,
      risks: str,
    }),
  },
  trends: { type: "array", items: obj({ trend: str, relevance: str }) },
  action_plan: obj({ days_30: strList, days_60: strList, days_90: strList }),
  coach_challenge: str,
  session_questions: strList,
});

export const CV_SCHEMA = obj({
  name: str,
  headline: str,
  contact: obj({ email: str, phone: str, location: str, links: strList }),
  summary: str,
  key_skills: strList,
  experience: {
    type: "array",
    items: obj({ title: str, organisation: str, location: str, dates: str, bullets: strList }),
  },
  education: { type: "array", items: obj({ qualification: str, institution: str, dates: str }) },
  certifications: strList,
  additional: { type: "array", items: obj({ heading: str, items: strList }) },
  tailoring_notes: strList,
  to_verify: strList,
});
