<p align="center">
  <img src="./public/brand/kame-crew-icon-512.png" alt="KameCrew" width="88" />
</p>

# KameCrew

**A web app for building a personal team of companions, each with its own personality, instructions, and workspace.**

Pick curated companions or create your own. Chat in a three-panel workspace, track token usage, and upgrade to Pro with Stripe. Built with **Next.js 15**, **Convex**, **Google sign-in**, and **Eden AI** for multi-model chat.

<p align="center">
  <img src="./docs/screenshots/landing-hero.png" alt="KameCrew landing page" width="900" />
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#documentation">Documentation</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind-3-38bdf8?style=flat-square&logo=tailwindcss" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Convex-Backend-000?style=flat-square" alt="Convex" />
  <img src="https://img.shields.io/badge/Eden_AI-API-7C3AED?style=flat-square" alt="Eden AI" />
  <img src="https://img.shields.io/badge/Stripe-Payments-635bff?style=flat-square&logo=stripe" alt="Stripe" />
  <img src="https://img.shields.io/badge/PWA-Ready-5A0FC8?style=flat-square" alt="PWA" />
  <img src="https://img.shields.io/badge/Vercel-000?style=flat-square&logo=vercel" alt="Vercel" />
  <img src="https://img.shields.io/badge/Google-OAuth-4285F4?style=flat-square&logo=google" alt="Google OAuth" />
</p>

---

## Features

### Companions

- **10 curated companions** covering fitness, writing, email, code, tutoring, finance, and more
- **Custom companions** with a name, title, avatar, and instructions
- **Multi-select onboarding** when you first sign in
- **Per-companion settings** for instructions, starter suggestions, and model choice on Pro

### Workspace

- **Three-panel desktop layout**: companion list, chat, and settings
- **Mobile shell** with Companions, Chat, and Settings tabs
- **Markdown chat** with code blocks and copy buttons
- **Suggestion chips** on the empty chat screen
- **Chat history** with per-chat delete
- Search companions by name or title
- Active companion highlight across the sidebar and settings panel

### AI and models

- Chat through **[Eden AI](https://www.edenai.co/)** (`/api/eden-ai-model`)
- **Gemini 2.5 Flash**, **GPT-4o mini**, **GPT-3.5 Turbo**, **Mistral Pixtral Large**, and **Claude Haiku 4.5**
- Token usage tracked and deducted per companion reply

### Authentication and billing

- **Sign in with Google** through `@react-oauth/google`
- User records and credits in **Convex**
- **Free plan** with 5,000 tokens
- **Pro plan** with 10,000 tokens a month for $10
- **Stripe Checkout**, webhooks, one-time top-ups, and subscription cancel
- Profile modal with usage, current plan, upgrade, and cancel

### Marketing site

- Full landing page: hero, product tour, video walkthrough, features, design principles, philosophy, pricing, reviews, and CTA
- **Light and dark mode**
- **PWA manifest**, app icons, maskable icons, and Apple touch icons
- Public `/` route. App routes require sign-in

---

## Screenshots

### Marketing

|                     Landing                     |                        Light mode                        |
| :---------------------------------------------: | :------------------------------------------------------: |
| ![Landing](./docs/screenshots/landing-hero.png) | ![Light mode](./docs/screenshots/landing-hero-light.png) |

|                       Features                       |                       Product tour                       |
| :--------------------------------------------------: | :------------------------------------------------------: |
| ![Features](./docs/screenshots/landing-features.png) | ![Product tour](./docs/screenshots/landing-showcase.png) |

|                      Pricing                       |                         Reviews                         |
| :------------------------------------------------: | :-----------------------------------------------------: |
| ![Pricing](./docs/screenshots/landing-pricing.png) | ![Reviews](./docs/screenshots/landing-testimonials.png) |

|                  Design principles                   |                  Video walkthrough                   |
| :--------------------------------------------------: | :--------------------------------------------------: |
| ![Design](./docs/screenshots/landing-principles.png) | ![Walkthrough](./docs/screenshots/landing-video.png) |

|                      Our philosophy                      |
| :------------------------------------------------------: |
| ![Philosophy](./docs/screenshots/landing-philosophy.png) |

|                  Sign in                   |                 Final CTA                  |
| :----------------------------------------: | :----------------------------------------: |
| ![Sign in](./docs/screenshots/sign-in.png) | ![CTA](./docs/screenshots/landing-cta.png) |

### Onboarding

|                Choose companions                 |                   Selected companions                   |
| :----------------------------------------------: | :-----------------------------------------------------: |
| ![Onboarding](./docs/screenshots/assistants.png) | ![Selected](./docs/screenshots/assistants-selected.png) |

### Workspace

|                      Empty chat                      |              Active conversation               |
| :--------------------------------------------------: | :--------------------------------------------: |
| ![Workspace](./docs/screenshots/workspace-empty.png) | ![Chat](./docs/screenshots/workspace-chat.png) |

|                     Chat history                     |                       Mobile chat                       |
| :--------------------------------------------------: | :-----------------------------------------------------: |
| ![History](./docs/screenshots/workspace-history.png) | ![Mobile chat](./docs/screenshots/workspace-mobile.png) |

|                            Mobile companions                             |
| :----------------------------------------------------------------------: |
| ![Mobile companions](./docs/screenshots/workspace-mobile-companions.png) |

### Modals

|                     Add Companion                      |                      Edit companion                      |
| :----------------------------------------------------: | :------------------------------------------------------: |
| ![Add companion](./docs/screenshots/add-companion.png) | ![Edit companion](./docs/screenshots/edit-companion.png) |

|            Profile and billing             |                 Upgrade to Pro                 |
| :----------------------------------------: | :--------------------------------------------: |
| ![Profile](./docs/screenshots/profile.png) | ![Upgrade](./docs/screenshots/pricing-pro.png) |

---

## Tech Stack

| Layer              | Technology                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Framework          | [Next.js 15](https://nextjs.org/) (App Router)                                                                             |
| UI                 | [React 18](https://react.dev/), [Tailwind CSS 3](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/) (New York) |
| Motion             | [Motion](https://motion.dev/) plus custom CSS animations                                                                   |
| Typography         | [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans)                                                   |
| **Backend / DB**   | [Convex](https://www.convex.dev/) (real-time queries and mutations)                                                        |
| **Authentication** | [Google OAuth](https://developers.google.com/identity) (`@react-oauth/google`)                                             |
| **AI**             | [Eden AI](https://www.edenai.co/) unified API                                                                              |
| **Payments**       | [Stripe](https://stripe.com/) Checkout and webhooks                                                                        |
| **Hosting**        | [Vercel](https://vercel.com/)                                                                                              |
| Toasts             | [Sonner](https://sonner.emilkowal.ski/)                                                                                    |
| Markdown           | `react-markdown`                                                                                                           |
| PWA                | Web manifest, maskable icons, Apple touch icons                                                                            |

---

## Documentation

- [Brand assets](./docs/brand-assets.md): icon master, exports, and regeneration
- [Screenshot inventory](./docs/screenshots/README.md): every image used above
- [Agent context](./AGENTS.md): stack rules, data model, and repo conventions

---

## License

MIT. Use as a portfolio reference with attribution.

---

<p align="center">
  A workspace for a team of companions.
</p>
