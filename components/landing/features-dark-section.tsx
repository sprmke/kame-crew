'use client';

import { Layers, Users, Wand2 } from 'lucide-react';
import { ScrollReveal } from './scroll-reveal';

const pillars = [
  {
    icon: Users,
    title: 'Distinct identities',
    description:
      'Each companion has a name, face, and specialty. Switch between them without starting over.',
  },
  {
    icon: Wand2,
    title: 'Custom instructions',
    description:
      'Write the instructions, pick the model, and set the tone for each companion.',
  },
  {
    icon: Layers,
    title: 'One workspace',
    description:
      "The companion list, chat, and settings share one screen, so you don't need extra tabs.",
  },
];

export function FeaturesDarkSection() {
  return (
    <section className="landing-dark-section relative overflow-hidden py-24 sm:py-32">
      <div className="landing-dark-mesh pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-chart-2">
            Design principles
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Built around your companions
          </h2>
          <p className="mt-5 text-lg text-white/70">
            Each companion has a name, face, and instructions, and they all live
            in one workspace.
          </p>
        </ScrollReveal>

        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {pillars.map((pillar, i) => (
            <ScrollReveal key={pillar.title} delay={i * 100}>
              <div className="h-full rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition-all duration-300 hover:border-white/20 hover:bg-white/10">
                <div className="icon-well-lg mb-6 bg-primary/20 text-primary">
                  <pillar.icon className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold text-white">{pillar.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/65">
                  {pillar.description}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PhilosophySection() {
  return (
    <section id="philosophy" className="scroll-mt-24 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <ScrollReveal>
            <p className="section-eyebrow">Our Philosophy</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Intelligence with personality
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
              Each companion has a name, a face, and its own instructions, so
              you know who you&apos;re talking to.
            </p>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              Setup is quick, and chat stays out of your way.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={150} direction="left">
            <div className="surface-card p-8 sm:p-10">
              <blockquote className="text-xl font-medium leading-relaxed text-foreground sm:text-2xl">
                &ldquo;A model that knows your context is more useful than a
                smarter one that doesn&apos;t.&rdquo;
              </blockquote>
              <p className="mt-6 text-sm font-semibold text-muted-foreground">
                The KameCrew team
              </p>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
