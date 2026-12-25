import type { CreateUserResponse, ParentDto } from "@baatein/contracts";
import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { createContainer } from "../src/container.js";

const container = createContainer(loadEnv());
const app = createApp(container);

const amma = {
  name: "Amma",
  relation: "Amma",
  phone: "98765 43210",
  language: "ta-IN",
  ritualDay: 0,
  ritualTime: "09:30",
};

function call(method: string, path: string, opts: { token?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = {};
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  return app.request(path, {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

async function signUp(name = "Ravi") {
  const res = await call("POST", "/api/v1/users", { body: { name, language: "hi-IN" } });
  expect(res.status).toBe(201);
  return ((await res.json()) as CreateUserResponse).token;
}

beforeEach(async () => {
  await container.database.db.execute(sql`TRUNCATE users, parents CASCADE`);
});

afterAll(async () => {
  await container.database.close();
});

describe("health", () => {
  it("reports the database as reachable", async () => {
    const res = await call("GET", "/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, db: true });
  });
});

describe("users", () => {
  it("returns a token that unlocks /me, and never leaks the token hash", async () => {
    const token = await signUp();
    const me = await call("GET", "/api/v1/me", { token });
    expect(me.status).toBe(200);
    const body = await me.json();
    expect(body).toMatchObject({ name: "Ravi", language: "hi-IN" });
    expect(body).not.toHaveProperty("tokenHash");

    const renamed = await call("PATCH", "/api/v1/me", { token, body: { name: "Ravi K" } });
    expect(await renamed.json()).toMatchObject({ name: "Ravi K", language: "hi-IN" });
  });

  it("rejects missing or wrong tokens with 401", async () => {
    expect((await call("GET", "/api/v1/me")).status).toBe(401);
    expect((await call("GET", "/api/v1/parents", { token: "nope" })).status).toBe(401);
  });
});

describe("parents", () => {
  it("supports create, list, read, update and delete", async () => {
    const token = await signUp();

    const created = await call("POST", "/api/v1/parents", { token, body: amma });
    expect(created.status).toBe(201);
    const parent = (await created.json()) as ParentDto;
    expect(parent.phone).toBe("+919876543210");

    const list = (await (await call("GET", "/api/v1/parents", { token })).json()) as ParentDto[];
    expect(list.map((p) => p.id)).toEqual([parent.id]);

    const updated = await call("PATCH", `/api/v1/parents/${parent.id}`, { token, body: { ritualTime: "19:00" } });
    expect(await updated.json()).toMatchObject({ ritualTime: "19:00", name: "Amma" });

    expect((await call("DELETE", `/api/v1/parents/${parent.id}`, { token })).status).toBe(204);
    expect((await call("GET", `/api/v1/parents/${parent.id}`, { token })).status).toBe(404);
  });

  it("returns 400 with a message per bad field", async () => {
    const token = await signUp();
    const res = await call("POST", "/api/v1/parents", {
      token,
      body: { ...amma, phone: "12345", ritualDay: 9 },
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string; fields: Record<string, string> } };
    expect(body.error.code).toBe("validation_failed");
    expect(Object.keys(body.error.fields).sort()).toEqual(["phone", "ritualDay"]);
  });

  it("hides one user's parents from another user", async () => {
    const owner = await signUp("Ravi");
    const stranger = await signUp("Stranger");
    const parent = (await (await call("POST", "/api/v1/parents", { token: owner, body: amma })).json()) as ParentDto;

    const path = `/api/v1/parents/${parent.id}`;
    expect((await call("GET", path, { token: stranger })).status).toBe(404);
    expect((await call("PATCH", path, { token: stranger, body: { name: "X" } })).status).toBe(404);
    expect((await call("DELETE", path, { token: stranger })).status).toBe(404);
    expect(await (await call("GET", "/api/v1/parents", { token: stranger })).json()).toEqual([]);
    expect((await call("GET", path, { token: owner })).status).toBe(200);
  });

  it("treats a malformed id as not found", async () => {
    const token = await signUp();
    expect((await call("GET", "/api/v1/parents/not-a-uuid", { token })).status).toBe(404);
  });
});
