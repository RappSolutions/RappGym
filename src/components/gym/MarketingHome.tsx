import { Link } from "@tanstack/react-router";
import logo from "@/assets/RappGym_1024.png";
import { Button } from "@/components/ui/button";
import { AppEntryLink, PublicFrame } from "@/components/gym/PublicFrame";

const points: readonly (readonly [string, string])[] = [
  ["Log a set in seconds", "Your last weight and reps are ready. Adjust, tap Done, move on."],
  ["Circuits or straight sets", "Jump between stations when a machine is busy. Nothing gets lost or skipped."],
  ["Train where you are", "Home gym, hotel gym or the big gym. You only see exercises the place supports."],
  ["Progress you can read", "Weight lifted per day and week, personal bests and a summary after every workout."],
  ["Plans when you want them", "Ask the AI for a workout built from your history, goals and location."],
  ["Your data stays yours", "No leaderboard, no feed. Export everything to Excel or PDF whenever you like."],
];

export function MarketingHome() {
  return (
    <PublicFrame>
      <section className="border-b pb-10 text-center">
        <img src={logo} alt="RappGym" width={176} height={176} fetchPriority="high" className="mx-auto size-44 object-contain" />
        <h1 className="mt-4 font-display text-4xl font-bold text-brand-blue sm:text-5xl">Smart workouts. Zero friction.</h1>
        <p className="mx-auto mt-3 max-w-xl text-lg">
          <b>Log sets in seconds</b> with pre-filled weights and reps.
          <br/>
          <b>Train in circuits or straight sets</b>, jumping between stations.
          <br/>
          <b>Generate AI workouts</b> tailored to your goals, limits, and gear.
          <br/>
          <b>Track instant stats</b> — rounds, duration, pace, and total tonnage.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <AppEntryLink>Open the app</AppEntryLink>
          </Button>
          <Button asChild variant="outline">
            <Link to="/exercises">Browse exercises</Link>
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Free to start. Sign in with Google or Microsoft.</p>
      </section>
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {points.map(([title, text]) => (
          <div key={title}>
            <h2 className="font-display text-xl font-bold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
      <section className="grid gap-6 border-t pt-6 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl font-bold">Become a supporter</h2>
          <p className="mt-2 leading-relaxed">€4 per month or €40 per year unlocks your own locations and more AI planning.</p>
          <Link to="/membership" className="mt-2 inline-block text-sm underline">What supporters get →</Link>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold">Built by someone who trains</h2>
          <p className="mt-2 leading-relaxed">I built RappGym for my own workouts at home, in hotels and at the gym. Now it is yours too.</p>
          <a href="https://jonasr.app/me/" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm underline">Jonas Rapp →</a>
        </div>
      </section>
    </PublicFrame>
  );
}
