'use client';

import {
  Bot,
  Brain,
  MessageSquare,
  Palette,
  Shield,
  Sparkles,
} from 'lucide-react';
import { ScrollReveal } from './scroll-reveal';

const features = [
  {
    icon: Bot,
    title: 'Specialized companions',
    description:
      'Ready-made companions for coding, writing, tutoring, fitness, and more.',
  },
  {
    icon: Palette,
    title: 'Fully customizable',
    description:
      'Create companions with your own avatars, names, titles, and instructions.',
  },
  {
    icon: Brain,
    title: 'Multi-model AI',
    description:
      'Switch between Gemini, GPT, Claude, and Mistral. Pick the best model for each task.',
  },
  {
    icon: MessageSquare,
    title: 'Rich chat',
    description:
      'Markdown, suggestion chips, and a workspace built for conversation.',
  },
  {
    icon: Sparkles,
    title: 'Smart suggestions',
    description:
      'Each companion comes with starter prompts, so you never face a blank screen.',
  },
  {
    icon: Shield,
    title: 'Secure sign-in',
    description:
      'Sign in with Google. Usage is tracked by token, and Pro is optional.',
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <p className="section-eyebrow">Features</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Everything you need in one workspace
          </h2>
          <p className="mt-5 text-lg text-muted-foreground">
            One workspace for a team of companions, each with its own
            personality.
          </p>
        </ScrollReveal>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => (
            <ScrollReveal key={feature.title} delay={i * 80}>
              <div className="group h-full rounded-3xl border border-border/50 bg-card p-8 shadow-elevated transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated-lg">
                <div className="icon-well-lg mb-6 bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-105">
                  <feature.icon className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
