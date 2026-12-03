export function LogoMarquee() {
  const tags = [
    'Code Writer',
    'Email Writer',
    'Fitness Coach',
    'Bug Fixer',
    'Personal Tutor',
    'YouTube Script Writer',
    'Grammar Fixer',
    'Finance Advisor',
  ];
  const items = [...tags, ...tags];

  return (
    <section className="border-y border-border/40 bg-muted/20 py-8">
      <div className="overflow-hidden">
        <div className="landing-marquee flex w-max gap-12 px-4">
          {items.map((tag, i) => (
            <span
              key={`${tag}-${i}`}
              className="whitespace-nowrap text-sm font-semibold text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
