import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  IMMUTABLE_ASSET_CACHE_CONTROL,
  REVALIDATE_CACHE_CONTROL,
  STATIC_MEDIA_CACHE_CONTROL,
  responseCacheControl,
} from "./cache-policy.ts";

describe("responseCacheControl", () => {
  it("keeps only successful content-hashed build assets immutable", () => {
    for (const pathname of [
      "/assets/index-C4qpzQj3.js",
      "/assets/styles-B_9ph-23.css",
    ]) {
      assert.equal(responseCacheControl({ pathname }), IMMUTABLE_ASSET_CACHE_CONTROL);
    }
  });

  it("limits media and fixed font URLs to one hour", () => {
    for (const pathname of [
      "/fonts/de-v1/bsc-300.woff2",
      "/fonts/de-v1/barlow-400.woff2",
      "/media/lack-1200.avif",
      "/media/hero-loop.webm",
      "/fonts/barlow-300.woff2",
      "/favicon.svg",
    ]) {
      assert.equal(responseCacheControl({ pathname }), STATIC_MEDIA_CACHE_CONTROL);
    }
  });

  it("revalidates unhashed scripts and manifests", () => {
    for (const pathname of [
      "/assets/app.js",
      "/assets/home-page.css",
      "/assets/home-abc.css",
      "/index.html",
      "/site.webmanifest",
      "/__grok/manifest.webmanifest",
    ]) {
      assert.equal(responseCacheControl({ pathname }), REVALIDATE_CACHE_CONTROL);
    }
  });

  it("revalidates every public HTML request and never stores error HTML", () => {
    assert.equal(responseCacheControl({ pathname: "/", contentType: "text/html" }), "no-cache");
    assert.equal(responseCacheControl({ pathname: "/", contentType: "text/html", status: 500 }), "no-store");
    assert.equal(responseCacheControl({ pathname: "/assets/home-page-4Yf0ss5Y.css", status: 404 }), "no-store");
    assert.equal(responseCacheControl({ pathname: "/assets/home-page-Dm37u5ZD.css", status: 304 }), IMMUTABLE_ASSET_CACHE_CONTROL);
  });

  it("does not overwrite private or stricter cache directives", () => {
    for (const existing of [
      "private, max-age=60",
      "no-store",
      "public, no-cache",
      "Private=Set-Cookie",
    ]) {
      assert.equal(
        responseCacheControl({ pathname: "/assets/app-C4qpzQj3.js", existing }),
        undefined,
      );
    }
  });

  it("never makes a response that sets a session cookie public", () => {
    assert.equal(
      responseCacheControl({ pathname: "/", contentType: "text/html", hasSetCookie: true }),
      "private, no-store",
    );
  });

  it("does not assign asset caching to failures, redirects or writes", () => {
    for (const status of [301, 404, 500]) {
      assert.equal(responseCacheControl({ pathname: "/media/lack.avif", status }), undefined);
    }
    assert.equal(responseCacheControl({ pathname: "/media/lack.avif", method: "POST" }), undefined);
  });

  it("leaves dynamic API response caching to the endpoint", () => {
    assert.equal(
      responseCacheControl({ pathname: "/api/availability", contentType: "application/json" }),
      undefined,
    );
  });

  it("never exposes admin, session, draft, or revocable media responses to shared caches", () => {
    for (const pathname of ["/admin", "/admin/studio", "/_serverFn/studio-document", "/api/auth/get-session", "/api/studio-media/image.webp", "/api/studio-media-upload"]) {
      for (const method of ["GET", "HEAD", "POST"]) {
        assert.equal(responseCacheControl({ pathname, method, contentType: "text/html", existing: "public, max-age=3600" }), "private, no-store");
      }
    }
    assert.equal(responseCacheControl({ pathname: "/admin-guide", contentType: "text/html" }), REVALIDATE_CACHE_CONTROL);
  });

  it("revalidates HTML even if its URL resembles an asset", () => {
    assert.equal(
      responseCacheControl({
        pathname: "/assets/missing-C4qpzQj3.js",
        contentType: "text/html; charset=utf-8",
      }),
      REVALIDATE_CACHE_CONTROL,
    );
  });
});

