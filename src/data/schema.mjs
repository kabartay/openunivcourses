// Schemas for src/data/*.yaml, shared by the Astro content config and scripts/validate-data.mjs.
// Objects are strict, so a typo such as `vidoe: true` fails the build instead of being ignored.
// The validation script adds the cross-file checks a schema cannot express (see that file).
import { z } from 'astro/zod';

export const TOPICS = [
  'machine-learning', 'deep-learning', 'nlp', 'computer-vision', 'reinforcement-learning',
  'generative-models', 'llms', 'learning-theory', 'math-for-ml', 'probabilistic-models',
  'healthcare', 'biology', 'creative-ai', 'ai-foundations', 'data-science', 'programming',
  'multimodal', 'mlops',
];
export const LEVELS = ['intro', 'intermediate', 'advanced'];
export const TERMS = ['S', 'F', 'W', 'U']; // Spring, Fall, Winter, Summer

// Display names for the page: card badges and filter buttons.
export const TOPIC_LABELS = {
  'machine-learning': 'Machine learning', 'deep-learning': 'Deep learning', nlp: 'NLP',
  'computer-vision': 'Computer vision', 'reinforcement-learning': 'Reinforcement learning',
  'generative-models': 'Generative models', llms: 'LLMs', 'learning-theory': 'Learning theory',
  'math-for-ml': 'Math for ML', 'probabilistic-models': 'Probabilistic models', healthcare: 'Healthcare',
  biology: 'Biology', 'creative-ai': 'Creative AI', 'ai-foundations': 'AI foundations',
  'data-science': 'Data science', programming: 'Programming', multimodal: 'Multimodal', mlops: 'MLOps',
};
export const LEVEL_LABELS = { intro: 'Intro', intermediate: 'Intermediate', advanced: 'Advanced' };

const text = (min = 1) => z.string().trim().min(min);
const https = z.string().url().regex(/^https:\/\//, 'must start with https://');
// A calendar date written as a quoted string, "2026-10-19"; not in the future.
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a quoted date, "YYYY-MM-DD"')
  .refine((d) => !Number.isNaN(Date.parse(d)) && d <= new Date().toISOString().slice(0, 10), 'a real date, not in the future');

export const universitySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: text(3),
  short: text(2),
  logo: z.string().regex(/^[\w.-]+\.(svg|png|jpg|webp)$/, 'a file name in public/images/logos/'),
  website: https,
}).strict();

export const editionSchema = z.object({
  year: z.number().int().min(1990).max(new Date().getFullYear() + 1),
  term: z.enum(TERMS).optional(),
  url: https,
  video: z.literal(true).optional(),   // omit for a course page; `video: true` for lecture videos
  added: date.optional(),              // when this edition was added to the list (feed, Recently added)
}).strict();

export const courseFields = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  code: text().optional(),
  aliases: z.array(text()).min(1).optional(),
  title: text(3),
  description: text(20).max(150, 'at most 150 characters, so the card keeps its four-line layout'),
  topics: z.array(z.enum(TOPICS)).min(1).max(3).refine((t) => new Set(t).size === t.length, 'topics must not repeat'),
  level: z.enum(LEVELS),
  added: date.optional(),              // when the course was added; shows a New badge for 60 days
  editions: z.array(editionSchema).min(1),
};

// src/data/paths.yaml: short, ordered sequences of listed courses ("Start here").
// `course` is a course id: Astro passes reference('courses'), the validation script a string.
export const pathFields = (course) => ({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: text(3).max(40),
  description: text(10).max(110),
  steps: z.array(z.object({
    course,
    note: text(5).max(70),             // why this step: one short line
  }).strict()).min(3).max(6),
});
