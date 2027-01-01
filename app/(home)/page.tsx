import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { DashboardPreview } from "@/components/docs/dashboard-preview";
import ThemeToggle from "@/components/theme-toggle";
import { funnel } from "@/lib/fonts";
import { GHLogoIcon, Logo } from "@/lib/svg";
import { cn } from "@/lib/utils";

const container = "mx-auto w-[90%] max-w-[1180px]";
const heading = "text-[clamp(1.7rem,3vw,2.15rem)] leading-tight font-semibold tracking-[-0.045em]";
const description = cn(funnel.className, "text-lg leading-relaxed text-zinc-600 dark:text-zinc-400");
const action =
    "inline-flex items-center justify-center gap-2 rounded-lg border-2 px-3 py-3 text-[13px] font-medium transition-colors sm:px-5 sm:text-[15px] [&>svg]:size-4";
const primary = cn(action, "border-transparent bg-blue-600 text-white hover:bg-blue-700");
const secondary = cn(
    action,
    "border-zinc-300 hover:border-zinc-400 hover:bg-muted dark:border-zinc-600 dark:hover:border-zinc-400",
);

function Header() {
    return (
        <header className="border-b">
            <nav aria-label="Main" className={cn(container, "flex h-16 items-center justify-between sm:h-20")}>
                <Link
                    href="/"
                    className="flex items-center gap-1.5 text-[15px] font-semibold tracking-tight sm:gap-2 sm:text-xl"
                >
                    <Logo aria-hidden accent="var(--color-blue-600)" className="size-8 sm:size-10" />
                    HA Components
                </Link>
                <div className="flex items-center gap-3 text-sm font-medium sm:gap-7">
                    <Link href="/docs" aria-label="Documentation" className="py-2 hover:text-blue-500">
                        <span className="hidden sm:inline">Documentation</span>
                        <span className="sm:hidden">Docs</span>
                    </Link>
                    <a
                        href="https://github.com/jchu634/ha-components"
                        aria-label="GitHub"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 py-2 hover:text-blue-500"
                    >
                        <GHLogoIcon aria-hidden className="size-[18px] [&_path]:fill-current" />
                        <span className="hidden sm:inline">GitHub</span>
                    </a>
                    <div className="sm:border-l sm:pl-5">
                        <ThemeToggle
                            variant="ghost"
                            size="icon-lg"
                            className="rounded-full border-2 border-zinc-300 dark:border-zinc-600"
                        />
                    </div>
                </div>
            </nav>
        </header>
    );
}

function Intro() {
    return (
        <section className="border-b">
            <div className="grid items-center gap-6 py-12 min-[900px]:grid-cols-[53%_44%] min-[900px]:justify-between lg:py-16">
                <h1 className="text-[min(11.5vw,4.5rem)] leading-[1.03] font-bold tracking-[-0.058em] min-[900px]:text-[min(6.2vw,4.75rem)]">
                    Build Beautiful{" "}
                    <span className="block w-fit bg-linear-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-cyan-400">
                        Home Assistant
                    </span>{" "}
                    Dashboards
                </h1>
                <div className="max-w-lg">
                    <p className={cn(description, "text-pretty lg:text-xl")}>
                        Free and open-source components that give you complete control. Copy, paste, and customize to
                        create the perfect smart home interface.
                    </p>
                    <ul className={cn(funnel.className, "mt-5 grid gap-2.5")}>
                        {[
                            "Keep the source code in your own project.",
                            "Style every control with Tailwind CSS and shadcn/ui.",
                            "Start with ready-made light, camera, and switch controls.",
                        ].map((message) => (
                            <li key={message} className="flex items-start gap-2.5">
                                <Check
                                    aria-hidden
                                    className="mt-0.5 size-5 shrink-0 text-blue-600 dark:text-blue-400"
                                />
                                {message}
                            </li>
                        ))}
                    </ul>
                    <div className="mt-7 flex flex-wrap gap-2 sm:gap-3">
                        <Link className={primary} href="/docs">
                            Get Started <ArrowRight />
                        </Link>
                        <Link className={secondary} href="/docs/showcase">
                            View Showcase
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default function Home() {
    return (
        <div className="min-h-screen bg-white text-zinc-900 dark:bg-zinc-950 dark:text-white">
            <Header />
            <main className={container}>
                <Intro />
                <section className="pt-10" aria-labelledby="demo-title">
                    <h2 id="demo-title" className={heading}>
                        See It In Action
                    </h2>
                    <p className={cn(description, "mt-2 mb-6")}>
                        Interactive components that work seamlessly with Home Assistant
                    </p>
                    <DashboardPreview />
                </section>
                <section className="flex flex-wrap items-center justify-between gap-6 py-14 sm:py-20">
                    <div>
                        <h2 className={heading}>Ready to Get Started?</h2>
                        <p className={cn(description, "mt-3 max-w-lg")}>
                            Follow the installation guide and start building your custom Home Assistant dashboard in
                            minutes.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:*:w-full">
                        <Link className={primary} href="/docs/installation/installation">
                            Read Documentation <ArrowRight />
                        </Link>
                        <Link className={secondary} href="/docs/advanced/create-your-own">
                            Create Your Own
                        </Link>
                    </div>
                </section>
            </main>
            <footer
                className={cn(
                    container,
                    "flex flex-wrap justify-between gap-2 border-t py-8 text-sm text-zinc-600 dark:text-zinc-400",
                )}
            >
                <span>Created by Joshua Chung (JCHU634).</span>
                <span>MIT Licensed.</span>
            </footer>
        </div>
    );
}
