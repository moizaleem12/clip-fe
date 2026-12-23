import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Resolve the same import alias used by Next when running TypeScript directly in Node.
registerHooks({
  resolve(name, context, next) {
    if (name === "./project-events" && context.parentURL.endsWith("/transcript-jobs.ts")) {
      return next(new URL("../src/lib/project-events.ts", import.meta.url).href, context);
    }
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

test("an empty project list is a successful response", async t => {
  const empty = { projects: [], total: 0 };
  mockResponse(t, empty);
  assert.deepEqual(await api.listProjects(), empty);
});

test("a failed list request can be retried with fresh project data", async t => {
  const fetch = mockResponse(t, {}, 503);
  await assert.rejects(api.listProjects(), { status: 503 });
  fetch.mock.mockImplementation(async () => Response.json({ projects: [project], total: 1 }));
  const controller = new AbortController();
  const result = await api.listProjects(controller.signal);
  assert.equal(result.projects[0].id, project.id);
  assert.equal(fetch.mock.calls.length, 2);
  const [, init] = fetch.mock.calls[1].arguments;
  assert.equal(init.cache, "no-store");
  assert.equal(init.signal, controller.signal);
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

const { subscribeToProject } = await import("../src/lib/project-events.ts");

function fakeStream(t) {
  const connections = [];
  class FakeEventSource extends EventTarget {
    static CLOSED = 2;
    closes = 0;
    constructor(url) {
      super();
      this.url = url;
      connections.push(this);
    }
    close() { this.closes++; }
    send(type, data) {
      this.dispatchEvent(new MessageEvent(type, { data: JSON.stringify(data) }));
    }
  }
  const previous = globalThis.EventSource;
  globalThis.EventSource = FakeEventSource;
  t.after(() => {
    if (previous) globalThis.EventSource = previous;
    else delete globalThis.EventSource;
  });
  return () => connections.at(-1);
}

for (const status of ["ready", "failed"]) {
  test("SSE handles progress, reconnect and " + status + " once", t => {
    const current = fakeStream(t);
    const received = [];
    const close = subscribeToProject("a/b", p => received.push(p), assert.fail);
    const stream = current();
    assert.equal(stream.url, api.getApiBaseUrl() + "/api/v1/projects/a%2Fb/events");
    stream.send("project_ready", project);
    stream.dispatchEvent(new MessageEvent("project_update", { data: "invalid" }));
    stream.readyState = 0;
    stream.onerror();
    assert.equal(stream.closes, 0);
    const active = { ...project, id: "a/b", status: "processing", job_status: "downloading", progress: 50 };
    stream.send("project_update", active);
    const final = { ...active, status, job_status: status, error_message: status === "failed" ? "Download failed" : null };
    stream.send("project_" + status, final);
    assert.equal(stream.closes, 1);
    stream.send("project_update", active);
    close();
    assert.deepEqual(received, [active, final]);
    assert.equal(stream.closes, 1);
  });
}

test("SSE cleanup ignores late events and reports permanent disconnects", t => {
  const current = fakeStream(t);
  const unavailable = t.mock.fn();
  const stop = subscribeToProject("demo", assert.fail, unavailable);
  stop();
  current().send("project_ready", project);
  assert.equal(current().closes, 1);
  subscribeToProject("demo", assert.fail, unavailable);
  current().readyState = 2;
  current().onerror();
  assert.equal(unavailable.mock.calls.length, 1);
});

test("transcription queues a bodyless POST and reads the same project", async t => {
  const job = { project_id: "a/b", status: "queued", stage: "Queued" };
  const fetch = mockResponse(t, job, 202);
  assert.deepEqual(await api.startTranscription(job.project_id), job);
  const [url, init] = fetch.mock.calls[0].arguments;
  assert.ok(url.endsWith("/projects/a%2Fb/transcribe"));
  assert.equal(init.method, "POST");
  assert.equal(init.body, undefined);
  const ready = { ...job, status: "ready", segments: [{ id: 0, start: 1, end: 2, text: "Hi" }] };
  fetch.mock.mockImplementation(async () => Response.json(ready));
  assert.deepEqual(await api.getTranscript(job.project_id), ready);
  assert.ok(fetch.mock.calls[1].arguments[0].endsWith("/projects/a%2Fb/transcript"));
});

test("transcript preserves missing status and rejects wrong projects and invalid cues", async t => {
  const fetch = mockResponse(t, { detail: "Missing" }, 404);
  await assert.rejects(api.getTranscript("demo"), { status: 404 });
  const ready = { project_id: "other", stage: "Done", status: "ready" };
  fetch.mock.mockImplementation(async () => Response.json(ready));
  await assert.rejects(api.getTranscript("demo"), { code: "invalid_response" });
  fetch.mock.mockImplementation(async () => Response.json({
    ...ready, project_id: "demo", segments: [{ id: 1, start: 10, end: 1, text: "Hi" }],
  }));
  await assert.rejects(api.getTranscript("demo"), { code: "invalid_response" });
});

const { TranscriptJobs } = await import("../src/lib/transcript-jobs.ts");

test("transcription waits for ready, starts once and consumes only matching SSE events", async t => {
  const current = fakeStream(t);
  const job = { project_id: "demo", status: "queued", stage: "Queued" };
  const fetch = mockResponse(t, job, 202);
  const jobs = new TranscriptJobs();
  const ready = map({ ...project, rights_confirmed: true });
  jobs.observe(ready);
  jobs.created({ ...ready, status: "Preparing" });
  assert.equal(fetch.mock.calls.length, 0);
  jobs.observe(ready);
  jobs.observe(ready);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(fetch.mock.calls.length, 1);
  const stream = current();
  stream.send("project_ready", project);
  stream.send("transcript_ready", { ...job, project_id: "other", status: "ready" });
  assert.equal(stream.closes, 0);
  stream.send("transcript_update", { ...job, status: "transcribing", progress: 55 });
  assert.equal(jobs.get("demo").data.progress, 55);
  stream.send("transcript_ready", { ...job, status: "ready", text: "Done" });
  assert.equal(stream.closes, 1);
  assert.equal(jobs.get("demo").data.text, "Done");
  jobs.observe(ready);
  assert.equal(fetch.mock.calls.length, 1);
});

test("failed ingestion never starts a transcript", t => {
  const jobs = new TranscriptJobs();
  const fetch = mockResponse(t, {});
  const ready = map({ ...project, rights_confirmed: true });
  jobs.created({ ...ready, status: "Preparing" });
  jobs.observe({ ...ready, status: "Failed" });
  jobs.observe(ready);
  assert.equal(fetch.mock.calls.length, 0);
});

test("refresh resumes transcription using one GET, failure closes SSE and allows retry", async t => {
  const storage = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } });
  t.after(() => { if (previous) Object.defineProperty(globalThis, "sessionStorage", previous); else delete globalThis.sessionStorage; });
  const current = fakeStream(t);
  const job = { project_id: "demo", status: "queued", stage: "Queued" };
  const fetch = mockResponse(t, job);
  const jobs = new TranscriptJobs();
  await jobs.load("demo", true);
  jobs.dispose();
  assert.equal(current().closes, 1);
  const resumed = new TranscriptJobs();
  resumed.observe(map(project));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(fetch.mock.calls.length, 2);
  assert.ok(fetch.mock.calls[1].arguments[0].endsWith("/transcript"));
  current().send("transcript_failed", { ...job, status: "failed" });
  assert.equal(current().closes, 1);
  assert.equal(resumed.get("demo").data.status, "failed");
  await resumed.load("demo", true);
  assert.equal(fetch.mock.calls[2].arguments[1].method, "POST");
  resumed.remove("demo");
  assert.equal(current().closes, 1);
});

const { captionFrames, frameAt } = await import("../src/lib/caption-timing.ts");

test("captions reveal words progressively without changing the transcript", () => {
  const segment = { start: 0, end: 8, text: "One two three four. Five six" };
  const frames = captionFrames(segment);
  assert.deepEqual(frames.map(f => f.words.join(" ")), ["One","One two","One two three","four.","Five","Five six"]);
  assert.equal(frameAt(frames, 8), undefined);
  assert.equal(segment.text, "One two three four. Five six");
  assert.ok(captionFrames(segment, 1).every(f => f.words.length === 1));
  assert.deepEqual(captionFrames({ ...segment, words: [null] }), frames);
});

test("word timings respect silence and exact seek boundaries", () => {
  const frames = captionFrames({ start: 0, end: 5, text: "Wait here", words: [
    { word: "Wait", start: 1, end: 2 }, { word: " here", start: 3, end: 4 },
  ] });
  assert.equal(frameAt(frames, 0.99), undefined);
  assert.deepEqual(frameAt(frames, 1).words, ["Wait"]);
  assert.equal(frameAt(frames, 2), undefined);
  assert.deepEqual(frameAt(frames, 3).words, ["here"]);
});

function configureUpload(t) {
  const previous = process.env.NEXT_PUBLIC_PROJECT_UPLOAD_PATH;
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_PROJECT_UPLOAD_PATH;
    else process.env.NEXT_PUBLIC_PROJECT_UPLOAD_PATH = previous;
  });
  process.env.NEXT_PUBLIC_PROJECT_UPLOAD_PATH = "/api/v1/projects/upload";
  return new File(["sample"], "sample.mp4", { type: "video/mp4" });
}

test("upload posts the original file as multipart and maps a queued job", async t => {
  const file = configureUpload(t);
  const signal = new AbortController().signal;
  const queued = { ...project, status: "pending", job_status: "queued", source_url: null };
  const fetchMock = mockResponse(t, { project: queued }, 202);
  const result = await api.uploadProjectVideo(file, signal);
  assert.ok(isProjectIngestionActive(map(result)));
  const [url, init] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, api.getApiBaseUrl() + "/api/v1/projects/upload");
  assert.equal(init.method, "POST");
  assert.equal(init.signal, signal);
  assert.equal(init.headers["Content-Type"], undefined);
  assert.equal(init.body.get("file").name, file.name);
  assert.equal(await init.body.get("file").text(), "sample");
  assert.equal(init.body.get("rights_confirmed"), "true");
});

test("uploads require an enabled API path and a valid file", async t => {
  const file = configureUpload(t);
  const fetchMock = mockResponse(t, {});
  const send = f => api.uploadProjectVideo(f, new AbortController().signal);
  await assert.rejects(send(new File([], "empty.mp4", { type: file.type })), /non-empty/);
  process.env.NEXT_PUBLIC_PROJECT_UPLOAD_PATH = "";
  await assert.rejects(send(file), /unavailable/);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("upload preserves rejection details and rejects missing projects", async t => {
  const file = configureUpload(t);
  const send = () => api.uploadProjectVideo(file, new AbortController().signal);
  const mock = mockResponse(t, { detail: "Unsupported video" }, 422);
  await assert.rejects(send(), { status: 422, message: "Unsupported video" });
  mock.mock.mockImplementation(async () => Response.json({ project: {} }));
  await assert.rejects(send(), { code: "invalid_response" });
});
