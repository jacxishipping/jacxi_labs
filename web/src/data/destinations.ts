export type Destination = {
  slug: string;
  label: string;
  index: string;
  eyebrow: string;
  title: string;
  summary: string;
  intro: string;
  hint: string;
  sections: { title: string; body: string; points?: string[] }[];
};

export const destinations: Destination[] = [
  {
    slug: "about",
    label: "About",
    index: "01",
    eyebrow: "Point of view / 01",
    title: "Intelligence should do more than impress.",
    summary: "A systems-first approach to making AI useful in the real world.",
    intro: "jacxiLabs is a new client-facing AI company. This concept introduces a point of view built around practical systems: carefully designed, engineered for context, and made to work alongside people.",
    hint: "About is the systems-first point of view behind the work.",
    sections: [
      { title: "From capability to consequence", body: "The question is not only what a model can generate. It is what a dependable system can help a person or team accomplish." },
      { title: "Designed as a whole", body: "Models, tools, data, interfaces, and operating constraints belong in the same design conversation—not in disconnected layers." },
      { title: "Built around the work", body: "The strongest starting point is a real task, a clear boundary, and an honest measure of whether the system makes the work better." },
    ],
  },
  {
    slug: "solutions",
    label: "Solutions",
    index: "02",
    eyebrow: "Applied engineering / 02",
    title: "Useful intelligence, shaped around the work.",
    summary: "Six connected areas of AI engineering, from agents to multimodal applications.",
    intro: "The approved service areas span the full path from an AI capability to a working experience. The right combination depends on the problem, the people using it, and the systems it must fit into.",
    hint: "Solutions covers six approved service areas—from agentic AI to multimodal systems.",
    sections: [
      { title: "Agentic AI systems", body: "Plan and coordinate bounded tasks with clear tools, checkpoints, and paths for human review." },
      { title: "AI automation", body: "Reduce repetitive handoffs by connecting models to real workflows and explicit operating rules." },
      { title: "Custom AI infrastructure", body: "Shape the model, data, orchestration, and deployment foundations around the requirements of a specific use case." },
      { title: "Intelligent business workflows", body: "Bring AI into the steps where it can help people move from information to action." },
      { title: "AI-powered applications", body: "Make complex model capabilities accessible through clear, purpose-built product experiences." },
      { title: "Multimodal AI systems", body: "Work across text, image, audio, and other input types when the task calls for more than one mode." },
    ],
  },
  {
    slug: "products",
    label: "Products",
    index: "03",
    eyebrow: "Product index / 03",
    title: "Products with status stated plainly.",
    summary: "AI Bridge and JX-VGPU, with release states, documentation, and downloads.",
    intro: "Two current product records are presented with their verified release status, intended use, documentation, and available release files. Readiness is stated separately from version numbers.",
    hint: "Products shows AI Bridge and JX-VGPU with release files and readiness boundaries.",
    sections: [],
  },
  {
    slug: "technology",
    label: "Technology",
    index: "04",
    eyebrow: "Engineering / 04",
    title: "The system is the product.",
    summary: "A technical framework for building AI that fits real operating environments.",
    intro: "This destination maps the engineering domains identified in the brief. It describes design scope—not a claim that a particular implementation, deployment, or security certification already exists.",
    hint: "Technology explains how orchestration, inference, integration, and deployment fit together.",
    sections: [
      { title: "Orchestration & agent architecture", body: "Choose models, tools, memory, and control flow around a task; make the boundaries and handoffs legible." },
      { title: "Inference & systems engineering", body: "Treat latency, reliability, observability, and cost as system design concerns to be measured against the use case." },
      { title: "Integration, security & privacy", body: "Connect with existing APIs and data carefully, with access boundaries and data handling considered from the start." },
      { title: "Deployment at scale", body: "Plan the path from a focused prototype to an operable service, including evaluation, monitoring, and change management." },
    ],
  },
  {
    slug: "research",
    label: "Research",
    index: "05",
    eyebrow: "Explorations / 05",
    title: "Curiosity, with its working shown.",
    summary: "A home for real experiments, engineering notes, and technical publications.",
    intro: "No research publications or experimental results were supplied for this prototype. This space will publish only work that can be described and reviewed on its own terms.",
    hint: "Research is reserved for experiments and results with their evidence and limits shown.",
    sections: [
      { title: "Questions worth testing", body: "Future notes can frame a specific question, describe the experiment, and make the limitations clear." },
      { title: "Evidence before claims", body: "Benchmarks, comparisons, and performance numbers belong here only with the setup and methodology needed to interpret them." },
    ],
  },
  {
    slug: "contact",
    label: "Contact",
    index: "06",
    eyebrow: "Start a conversation / 06",
    title: "Bring us the hard part.",
    summary: "Share the work you want AI to make possible.",
    intro: "A useful first conversation starts with the job to be done, the constraints around it, and what a better outcome would look like. Email jacxishipping@gmail.com directly while form delivery remains unavailable.",
    hint: "Contact opens a direct email fallback while form delivery is unavailable.",
    sections: [
      { title: "A little context goes a long way", body: "Tell us what you are trying to change, who the work is for, and where the current process gets stuck." },
    ],
  },
];

export function getDestination(slug: string) {
  return destinations.find((destination) => destination.slug === slug);
}
