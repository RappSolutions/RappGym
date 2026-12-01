import { ArrowUpRight, Code2, Dumbbell, Lightbulb, Share2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import portrait from "@/assets/jonas-rapp.png.asset.json";
import { Button } from "@/components/ui/button";
import { AppEntryLink, PublicFrame } from "./PublicFrame";

const ingredients = [
  { icon: Dumbbell, title: "Move", text: "A reason to get away from the keyboard." },
  { icon: Code2, title: "Build", text: "Make something I actually want to use." },
  { icon: Lightbulb, title: "Learn", text: "Keep finding things I didn't know yesterday." },
  { icon: Share2, title: "Share", text: "Let other people use something I genuinely enjoy." },
];

export function AboutPage() {
  return (
    <PublicFrame subtitle="About">
      <section className="border-b pb-8">
        <p className="text-sm font-medium text-muted-foreground">The person behind RappGym</p>
        <h1 className="mt-3 font-display text-4xl font-bold text-brand-blue sm:text-5xl">
          I like building things.<br />And lifting things.
        </h1>
        <div className="mt-6 flex items-center gap-4">
          <img src={portrait.url} alt="Jonas Rapp" width={96} height={96} className="size-24 shrink-0 rounded-full bg-muted object-contain" />
          <div className="min-w-0">
            <p className="font-display text-2xl font-bold">Jonas Rapp</p>
            <p className="mt-1 text-sm text-muted-foreground">Developer, software architect, and the person behind Rapp Solutions AB.</p>
          </div>
        </div>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed">
          RappGym started with my own workouts. It became a very good mix of moving, building,
          learning as I go, and sharing an app I really like. You don't need my reasons to enjoy it.
          Bring your own.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-[1fr_1.5fr]">
        <h2 className="font-display text-3xl font-bold">Lazy enough<br className="hidden sm:block" /> to build a tool.</h2>
        <div className="space-y-4 leading-relaxed">
          <p>I've been a developer since 1994. When something takes more work than it should, I tend to build a tool rather than keep doing it the hard way. Being lazy can be quite productive.</p>
          <p>Over the years I've released around 15 tools, including FetchXML Builder. Together they are used roughly 1.5 million times a year. Most started with the same thought: surely this could be easier.</p>
          <p>RappGym is another tool in that tradition. This time, the work involves weights rather than software.</p>
          <a href="https://jonasr.app/me/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-brand-blue underline underline-offset-4">More about my tools and work <ArrowUpRight aria-hidden className="size-4" /></a>
        </div>
      </section>

      <section className="border-y py-7">
        <h2 className="font-display text-3xl font-bold">Four things. One app.</h2>
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
          {ingredients.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon aria-hidden className="size-6 text-brand-blue" />
              <h3 className="mt-2 font-display text-xl font-bold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-[1fr_1.5fr]">
        <h2 className="font-display text-3xl font-bold">Movement isn't<br className="hidden sm:block" /> a personality.</h2>
        <div className="space-y-4 leading-relaxed">
          <p>Our bodies are built to move, and our brains like being active too. I don't see that as a trend, a pose, or a grand plan. It's biology. I'm just following my genes.</p>
          <p>On 2021-02-16, a severe stroke changed my life and affected my language and movement. There is no master plan for getting back. I keep my brain and body active, and keep going.</p>
          <a href="https://stroke.jonasr.app/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-brand-blue underline underline-offset-4">That story has its own website <ArrowUpRight aria-hidden className="size-4" /></a>
        </div>
      </section>

      <section className="grid gap-4 border-t pt-7 sm:grid-cols-[1fr_1.5fr]">
        <h2 className="font-display text-3xl font-bold">Less remembering.<br />More variety.</h2>
        <div className="space-y-4 leading-relaxed">
          <p>RappGym is for anyone who wants to spend less attention on recording a workout and more on doing it. Keep track of sets, move to another station when a machine is busy, and see what you actually did.</p>
          <p>It also makes training more fun. Optional AI plans suggest exercises that fit the equipment where you train, including ones you might not usually choose. More variation, less repeating the last workout just because it's familiar.</p>
          <p>Having fewer numbers to hold in your head can be especially useful with brain fatigue. That's a welcome extra benefit, not a requirement for using the app.</p>
        </div>
      </section>

      <section className="border-t pt-7">
        <h2 className="font-display text-3xl font-bold">Free to train. Optional to support.</h2>
        <p className="mt-4 max-w-2xl leading-relaxed">The core workout log is free. Supporter access adds your own training locations and a higher, still limited AI allowance, for €4 per month or €40 per year.</p>
        <p className="mt-3 max-w-2xl leading-relaxed">I didn't build this to get rich. Supporter payments help cover the real external costs of AI requests and database storage for private locations and their equipment. Rapp Solutions AB runs the app; supporting it helps keep that practical arrangement sustainable.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild><AppEntryLink>Let's train</AppEntryLink></Button>
          <Button asChild variant="outline"><Link to="/membership">Supporter details</Link></Button>
        </div>
      </section>
    </PublicFrame>
  );
}