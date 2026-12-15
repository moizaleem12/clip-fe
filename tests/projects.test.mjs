import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Resolve the same import alias used by Next when running TypeScript directly in Node.
registerHooks({
  resolve(name, context, next) {
    if (name === "@/src/lib/api-client") {
      return next(new URL("../src/lib/api-client.ts", import.meta.url).href, context);
    }
    return next(name, context);
  },
});

const api = await import("../src/lib/api-client.ts");
const { mapBackendProjectToUi: map, toCreateProjectRequest, isProjectIngestionActive } =
  await import("../src/lib/project-mapper.ts");

const request = toCreateProjectRequest({
  kind: "highlights", title: " Demo ", sourceUrl: " https://youtu.be/example ",
  rightsConfirmed: true, ratio: "16:9", mood: "Funny", prompt: " Test ",
});
const project = {
  ...request, id: "demo", created_at: new Date().toISOString(), status: "ready",
  job_status: "ready", progress: 100, media_metadata: { duration_seconds: 65, height: 720,
    width: 1280, filesize_bytes: 100 }, poster_url: "/poster", source_video_url: "/video",
};

function mockResponse(t, body, status = 200) {
  return t.mock.method(globalThis, "fetch", async () => Response.json(body, { status }));
}

test("create sends the expected settings and maps the returned media", async t => {
  const fetch = mockResponse(t, { project, message: "Created" }, 201);
  const result = map((await api.createProject(request)).project);
  const [url, init] = fetch.mock.calls[0].arguments;
  assert.equal(url, api.getApiBaseUrl() + "/api/v1/projects");
  assert.equal(init.method, "POST");
  assert.deepEqual(JSON.parse(init.body), {
    title: "Demo", kind: "highlights", source_url: "https://youtu.be/example",
    rights_confirmed: true, aspect_ratio: "16:9", content_style: "Funny",
    prompt: "Test", clip_count: 5, clip_duration_seconds: 30,
  });
  assert.equal(result.aspectRatio, "16:9");
  assert.equal(result.contentStyle, "Funny");
  assert.equal(result.duration, "1:05");
  assert.equal(result.videoUrl, api.getApiBaseUrl() + "/video");
  assert.equal(result.posterUrl, api.getApiBaseUrl() + "/poster");
});

test("list and detail preserve project identity and encode IDs", async t => {
  const fetch = mockResponse(t, { projects: [project], total: 1 });
  const list = await api.listProjects();
  fetch.mock.mockImplementation(async () => Response.json(project));
  assert.deepEqual(await api.getProject("a/b"), list.projects[0]);
  assert.match(fetch.mock.calls[1].arguments[0], /projects\/a%2Fb$/);
});

test("pending jobs and terminal failures map consistently", () => {
  const pending = map({ ...project, status: "pending", job_status: null, progress: 12 });
  assert.equal(pending.duration, "12%");
  assert.ok(isProjectIngestionActive(pending));
  const failed = map({ ...project, status: "failed", job_status: "downloading", error_message: "Unavailable" });
  assert.equal(failed.status, "Failed");
  assert.equal(failed.detail, "Unavailable");
  assert.equal(isProjectIngestionActive(failed), false);
});

for (const [status, body, message] of [
  [422, { detail: [{ msg: "Invalid URL" }] }, "Invalid URL"],
  [404, { detail: "Not found" }, "Not found"],
  [400, { error: { code: "invalid", message: "Bad input", details: [{ msg: "Check title" }] } }, "Check title"],
  [500, {}, "Request failed with status 500."],
  [200, { projects: [{}], total: 1 }, "Unexpected API response."],
]) {
  test("handles " + status + " - " + message, async t => {
    mockResponse(t, body, status);
    await assert.rejects(api.listProjects(), { name: "ApiClientError", status, message });
  });
}

test("network failures become typed API errors", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("offline"); });
  await assert.rejects(api.createProject(request), { code: "network_error", status: 0 });
});
