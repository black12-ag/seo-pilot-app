import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { z } from "zod";
const { testDb } = await vi.hoisted(async () => {
  const { createFirebaseTestDb } = await import("./firebase-test-db");
  const db = await createFirebaseTestDb();
  Object.assign(db.environment, {
    SIGN_UP_MODE: "open",
    RESEND_API_KEY: "synthetic-resend-key",
    EMAIL_FROM: "SEO Pilot <accounts@example.com>",
  });
  return { testDb: db };
});
vi.mock("cloudflare:workers", () => ({
  env: testDb.environment,
  waitUntil: () => {},
}));
vi.mock("@/db", () => ({ db: testDb.db }));
vi.mock("@/db/d1/client", () => ({ d1Db: testDb.db }));
vi.mock("@/db/pg/client", () => ({ pgDb: testDb.db }));
vi.mock("@/db/runBatch", () => ({ runBatch: testDb.runBatch }));
import { getAuth } from "@/lib/auth";
import { resolveHostedContext } from "@/middleware/ensure-user/hosted";
import { createFirebaseTestClient } from "./firebase-test-db";
import { createFirebaseTestTokens } from "./firebase-test-tokens";
import { usesOwnerServices } from "./owner-services";

const { request, cookies } = createFirebaseTestClient((input) =>
  getAuth().handler(input),
);
const password = "synthetic-password";
const emailSchema = z.object({
  to: z.array(z.string()),
  subject: z.string(),
  text: z.string(),
});
let fixture: Awaited<ReturnType<typeof createFirebaseTestTokens>>;
let emails: z.infer<typeof emailSchema>[] = [];

function signUp(email: string, withPassword = password) {
  return request("/sign-up/email", {
    name: "Someone",
    email,
    password: withPassword,
  });
}
function signIn(email: string, withPassword = password) {
  return request("/sign-in/email", { email, password: withPassword });
}
async function signInGoogle(email: string) {
  const idToken = await fixture.token({ sub: `google-${email}`, email });
  return request("/sign-in/firebase", { idToken });
}
/** Opens the link in the newest email, as its reader would. */
function openEmailedLink() {
  const link = emails.at(-1)?.text.match(/https:\S+/)?.[0];
  if (!link) throw new Error("No emailed link");
  return getAuth().handler(
    new Request(link, { headers: { "x-real-ip": "198.51.100.1" } }),
  );
}
const contextOf = (response: Response) =>
  resolveHostedContext(new Headers({ cookie: cookies(response) }));

beforeAll(async () => {
  fixture = await createFirebaseTestTokens();
});
beforeEach(async () => {
  emails = [];
  const google = fixture.mockNetwork();
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      if (input !== "https://api.resend.com/emails") return google(input, init);
      emails.push(emailSchema.parse(JSON.parse(z.string().parse(init?.body))));
      return Response.json({ id: "email" });
    },
  );
  await testDb.executeMultiple(
    'delete from apikey; delete from organization; delete from "user";',
  );
  // The administrator, whose own address needs no confirmation.
  expect((await signUp("owner@example.com")).status).toBe(200);
});
afterEach(() => vi.unstubAllGlobals());
afterAll(testDb.close);

describe(`open sign-up (${testDb.provider})`, () => {
  it("lets the administrator in without confirming an email", async () => {
    expect(emails).toHaveLength(0);
    const owner = await contextOf(await signIn("owner@example.com"));
    expect(owner.role).toBe("owner");
    expect(await usesOwnerServices(owner)).toBe(true);
  });

  it("gives a stranger a workspace of their own, without the owner's AI and keys, once they confirm their email", async () => {
    expect((await signUp("new@example.com")).status).toBe(200);
    expect((await signIn("new@example.com")).status).toBe(403);
    expect(emails.map(({ to }) => to)).toEqual([
      ["new@example.com"],
      ["new@example.com"],
    ]);

    const confirmed = await openEmailedLink();
    const stranger = await contextOf(confirmed);
    const owner = await contextOf(await signIn("owner@example.com"));
    expect(stranger.role).toBe("owner");
    expect(stranger.organizationId).not.toBe(owner.organizationId);
    expect(await usesOwnerServices(stranger)).toBe(false);
    await testDb.executeMultiple(
      `insert into projects (id,organization_id,name) values ('theirs','${stranger.organizationId}','Theirs'),('owners','${owner.organizationId}','Owners');`,
    );
    expect(await usesOwnerServices({ projectId: "theirs" })).toBe(false);
    expect(await usesOwnerServices({ projectId: "owners" })).toBe(true);
    expect((await signIn("new@example.com")).status).toBe(200);
  });

  it("resets a forgotten password from the emailed link", async () => {
    await signUp("forgot@example.com");
    const asked = await request("/request-password-reset", {
      email: "forgot@example.com",
      redirectTo: "https://seo.example.com/reset-password",
    });
    expect(asked.status).toBe(200);
    const opened = await openEmailedLink();
    const token = new URL(
      opened.headers.get("location") ?? "",
    ).searchParams.get("token");
    const newPassword = "another-synthetic-password";
    expect(
      (await request("/reset-password", { token, newPassword })).status,
    ).toBe(200);
    expect((await signIn("forgot@example.com")).status).toBe(401);
    // The reset link proved the address, so no second email is needed.
    expect((await signIn("forgot@example.com", newPassword)).status).toBe(200);
  });

  it("tells only the address's owner that it already has an account", async () => {
    const taken = await signUp("owner@example.com", "a-strangers-password");
    expect(taken.status).toBe(200);
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({
      to: ["owner@example.com"],
      subject: "You already have an SEO Pilot account",
    });
    expect(
      (await signIn("owner@example.com", "a-strangers-password")).status,
    ).toBe(401);
  });

  it("creates an account with Google, and takes an unconfirmed one over from whoever set its password", async () => {
    const google = await signInGoogle("google@example.com");
    expect(google.status).toBe(200);
    expect((await contextOf(google)).role).toBe("owner");

    await signUp("victim@example.com", "an-attackers-password");
    expect((await signInGoogle("victim@example.com")).status).toBe(200);
    expect(
      (await signIn("victim@example.com", "an-attackers-password")).status,
    ).toBe(401);
  });

  it("refuses throwaway addresses and more than 50 accounts a day", async () => {
    expect((await signUp("someone@mailinator.com")).status).toBe(400);
    const now = testDb.provider === "postgres" ? "now()" : String(Date.now());
    await testDb.executeMultiple(
      Array.from(
        { length: 49 },
        (_, i) =>
          `insert into "user" (id,name,email,created_at,updated_at) values ('u${i}','U','u${i}@example.com',${now},${now});`,
      ).join("\n"),
    );
    expect((await signUp("late@example.com")).status).toBe(429);
    expect((await signInGoogle("late@example.com")).status).toBe(429);
  });

  it("stops writing to one address after 5 emails in a day", async () => {
    await signUp("flood@example.com");
    for (let i = 0; i < 6; i += 1)
      await request("/request-password-reset", {
        email: "flood@example.com",
        redirectTo: "https://seo.example.com/reset-password",
      });
    expect(emails).toHaveLength(5);
  });
});
