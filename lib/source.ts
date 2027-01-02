import { loader } from "fumadocs-core/source";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { defineDocs } from "fumadocs-mdx/macro";
import { z } from "zod";

export const docs = defineDocs({
    dir: "content/docs",
    docs: {
        schema: pageSchema.extend({
            apiLink: z.string().optional(),
            sourceFile: z.string().optional(),
        }),
    },
    meta: {
        schema: metaSchema,
    },
});

// See https://fumadocs.vercel.app/docs/headless/source-api for more info
export const source = loader({
    // it assigns a URL to your pages
    baseUrl: "/docs",
    source: docs.toFumadocsSource(),
});
