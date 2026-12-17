import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/utils";

const PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
}> = [
  { path: "/", changeFrequency: "monthly", priority: 1.0 },
  { path: "/about", changeFrequency: "monthly", priority: 0.9 },
  { path: "/projects", changeFrequency: "monthly", priority: 0.9 },
  { path: "/resume", changeFrequency: "monthly", priority: 0.8 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.7 },
  { path: "/explore", changeFrequency: "monthly", priority: 0.7 },
  { path: "/explore/pokemon", changeFrequency: "monthly", priority: 0.6 },
  { path: "/explore/geo", changeFrequency: "monthly", priority: 0.6 },
  { path: "/playground", changeFrequency: "monthly", priority: 0.8 },
  { path: "/playground/type-racer", changeFrequency: "monthly", priority: 0.7 },
  { path: "/playground/prompt-run", changeFrequency: "monthly", priority: 0.7 },
  { path: "/playground/breakout", changeFrequency: "monthly", priority: 0.7 },
  { path: "/playground/asteroids", changeFrequency: "monthly", priority: 0.7 },
  { path: "/playground/style-lab", changeFrequency: "monthly", priority: 0.6 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl().replace(/\/+$/, "");
  const lastModified = new Date();

  return PUBLIC_ROUTES.map(({ path, changeFrequency, priority }) => ({
    url: `${siteUrl}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
