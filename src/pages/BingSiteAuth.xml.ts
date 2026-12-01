import type { APIRoute } from "astro";
import verification from "../data/bing-site-auth.xml?raw";
import { SITE_ORIGIN } from "../data/site-origin.ts";

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  if (url.origin !== SITE_ORIGIN) return new Response(null, { status: 404 });

  return new Response(verification, {
    headers: { "content-type": "application/xml; charset=utf-8" }
  });
};
