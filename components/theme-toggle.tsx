"use client";

import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ThemeToggle({ className, ...props }: React.ComponentProps<typeof Button>) {
    const { resolvedTheme, setTheme } = useTheme();

    return (
        <motion.div whileTap={{ scale: 1.05 }} whileHover={{ scale: 1.05 }}>
            <Button
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label="Toggle color theme"
                className={`group ${className ?? ""}`}
                {...props}
            >
                {/* Icon changing on hover disabled as it was too distracting */}
                <Sun
                    className={cn(
                        "block size-5 transition-all dark:hidden",
                        // "group-hover:hidden dark:group-hover:block",
                    )}
                />
                <Moon
                    className={cn(
                        "hidden size-5 transition-all dark:block",
                        // "group-hover:block dark:group-hover:hidden",
                    )}
                />
            </Button>
        </motion.div>
    );
}
