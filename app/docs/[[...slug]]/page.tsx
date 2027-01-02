import { createRelativeLink } from "fumadocs-ui/mdx";
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/page";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { source } from "@/lib/source";
import { getMDXComponents } from "@/mdx-components";

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
    const params = await props.params;
    const page = source.getPage(params.slug);
    if (!page) notFound();

    const { body: MDXContent, toc } = await page.data.load();

    return (
        <DocsPage toc={toc} full={page.data.full}>
            <div className="flex flex-wrap items-center gap-3">
                <DocsTitle>{page.data.title}</DocsTitle>
                {page.data.sourceFile && (
                    <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                            <a
                                href={`https://github.com/jchu634/ha-components/blob/main/components/ha-ui/${page.data.sourceFile}`}
                                rel="noreferrer noopener"
                                target="_blank"
                            />
                        }
                    >
                        View Source
                        <ExternalLink />
                    </Button>
                )}
                {page.data.apiLink && (
                    <Button
                        className="w-20 outline"
                        size="sm"
                        variant="secondary"
                        role="link"
                        nativeButton={false}
                        render={<Link href={page.data.apiLink} rel="noreferrer noopener" target="_blank" />}
                    >
                        API
                        <ExternalLink />
                    </Button>
                )}
            </div>
            <DocsDescription>{page.data.description}</DocsDescription>

            <DocsBody>
                <MDXContent
                    components={getMDXComponents({
                        // This allows you to link to other pages with relative file paths
                        a: createRelativeLink(source, page),
                    })}
                />
            </DocsBody>
        </DocsPage>
    );
}

export async function generateStaticParams() {
    return source.generateParams();
}

export async function generateMetadata(props: PageProps<"/docs/[[...slug]]">): Promise<Metadata> {
    const params = await props.params;
    const page = source.getPage(params.slug);
    if (!page) notFound();

    return {
        title: page.data.title,
        description: page.data.description,
    };
}
