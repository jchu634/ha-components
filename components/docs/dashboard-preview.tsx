"use client";

import { Fan, HousePlug, Lightbulb, LockKeyhole, LockKeyholeOpen, Moon, Sun } from "lucide-react";
import { useState } from "react";
import CameraPreview from "@/components/docs/camera-preview";
import { useMockLight } from "@/components/docs/light-preview";
import css from "@/components/docs/showcase/preview.module.css";
import TogglePreview from "@/components/docs/toggle-preview";
import TriggerButtonPreview from "@/components/docs/trigger-preview";
import WeatherPreview from "@/components/docs/weather-preview";
import { LightControls } from "@/components/ha-ui/light-controls";
import { cn } from "@/lib/utils";

const scenes = [
    { name: "Day", icon: Sun, brightness: 205, temperature: 3500, fan: true, locked: false },
    { name: "Night", icon: Moon, brightness: 65, temperature: 2300, fan: false, locked: true },
    { name: "Away", icon: HousePlug, brightness: 0, temperature: 3500, fan: false, locked: true },
];

const panel = "flex min-w-0 flex-col justify-between gap-3 rounded-2xl border bg-card p-4 shadow-xs";

export function DashboardPreview() {
    const light = useMockLight(scenes[0].brightness);
    const [fan, setFan] = useState(scenes[0].fan);
    const [locked, setLocked] = useState(scenes[0].locked);
    const brightness = light.on ? light.brightness : 0;
    const LockIcon = locked ? LockKeyhole : LockKeyholeOpen;

    function applyScene(scene: (typeof scenes)[number]) {
        light.setActiveMode("color_temp");
        light.setColorTempK(scene.temperature);
        // Keep the last brightness so switching the light back on restores it.
        if (scene.brightness) light.setBrightness(scene.brightness);
        else light.setOn(false);
        setFan(scene.fan);
        setLocked(scene.locked);
    }

    return (
        <div
            className={cn(
                css.preview,
                "@container rounded-3xl border bg-zinc-50! text-foreground shadow-xs [--primary:var(--color-blue-600)] [--primary-foreground:white] dark:bg-zinc-900!",
            )}
        >
            <div className="grid gap-4 p-3 @md:p-5 @2xl:grid-cols-2 @4xl:grid-cols-[1.35fr_minmax(17rem,1fr)_minmax(16.5rem,1fr)] @5xl:p-6">
                <fieldset aria-label="Home scenes" className="col-span-full flex min-w-0 gap-2 @md:justify-self-end">
                    {scenes.map((scene) => {
                        const active =
                            scene.fan === fan &&
                            scene.locked === locked &&
                            scene.brightness === brightness &&
                            (!light.on ||
                                (light.activeMode === "color_temp" && light.colorTempK === scene.temperature));
                        return (
                            <TriggerButtonPreview
                                key={scene.name}
                                aria-pressed={active}
                                variant={active ? "default" : "ghost"}
                                onClick={() => applyScene(scene)}
                                className="h-9 flex-1 cursor-pointer border-2 px-1 text-xs data-[variant=ghost]:border-zinc-300 data-[variant=ghost]:bg-card @md:px-4 @md:text-sm dark:data-[variant=ghost]:border-zinc-600"
                            >
                                <scene.icon /> {scene.name}
                            </TriggerButtonPreview>
                        );
                    })}
                </fieldset>
                <div className="flex min-w-0 items-center overflow-hidden rounded-2xl bg-black @2xl:[&_media-controller]:h-full @2xl:[&_video]:h-full @2xl:[&_video]:w-full">
                    <CameraPreview autoPlay />
                </div>
                <div className={panel}>
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-medium">
                            <Lightbulb className="size-5 text-amber-500" /> Ceiling light
                        </h3>
                        <output className="text-sm text-muted-foreground tabular-nums">
                            {light.on ? `${Math.round((brightness / 255) * 100)}%` : "Off"}
                        </output>
                    </div>
                    <div className={cn(css.light, "flex flex-1 items-center justify-center-safe overflow-x-auto py-1")}>
                        <LightControls {...light} variant="Default" />
                    </div>
                </div>
                <div className="grid min-w-0 gap-4 @2xl:col-span-2 @2xl:grid-cols-2 @4xl:col-span-1 @4xl:grid-cols-1">
                    <section
                        aria-label="Weather"
                        className={cn(panel, "justify-center text-sm [&>div]:w-full [&>div]:p-0")}
                    >
                        <WeatherPreview maximumForecastShown={5} OptionalFeatures={["temperature"]} />
                    </section>
                    <fieldset aria-label="Device toggles" className={cn(panel, "justify-center text-sm")}>
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 font-medium">
                                <Fan
                                    className={cn(
                                        "size-5 text-violet-500",
                                        fan && "motion-safe:animate-[spin_5s_linear_infinite]",
                                    )}
                                />
                                Ceiling fan
                            </span>
                            <TogglePreview aria-label="Ceiling fan" checked={fan} onCheckedChange={setFan} />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 font-medium">
                                <LockIcon className="size-5 text-blue-500" /> Front door
                            </span>
                            <TogglePreview aria-label="Front door lock" checked={locked} onCheckedChange={setLocked} />
                        </div>
                    </fieldset>
                </div>
            </div>
        </div>
    );
}
