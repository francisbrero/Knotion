import { expect } from "@playwright/test";
import {
  execFileSync,
  spawn,
  spawnSync,
  type ChildProcess,
} from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const host = "127.0.0.1";

async function port() {
  const socket = createServer().listen(0, host);
  await once(socket, "listening");
  const address = socket.address();
  socket.close();
  if (!address || typeof address === "string") throw Error("No TCP port");
  return address.port;
}

export default async function setup() {
  const bin = spawnSync("pg_config", ["--bindir"], {
    encoding: "utf8",
  }).stdout?.trim();
  if (
    !bin ||
    !existsSync(join(bin, "pg_ctl")) ||
    !existsSync(join(bin, "initdb"))
  )
    throw Error(
      "Install PostgreSQL server tools and put pg_config on PATH. See README.md#end-to-end-tests.",
    );
  const pgctl = join(bin, "pg_ctl");

  // A copy keeps local .env files, OAuth keys, dev builds and extension/dist out of tests.
  const dir = mkdtempSync(join(tmpdir(), "knotion-"));
  const data = join(dir, "pgdata");
  let next: ChildProcess | undefined;
  async function cleanup() {
    if (next?.kill("SIGTERM")) await once(next, "exit");
    if (existsSync(join(data, "postmaster.pid"))) {
      execFileSync(pgctl, ["-D", data, "-m", "fast", "-w", "stop"]);
    }
    rmSync(dir, { recursive: true, force: true });
  }

  try {
    for (const path of [
      "src",
      "public",
      "prisma",
      "tsconfig.json",
      "package.json",
      "postcss.config.js",
      "next.config.js",
      "tests",
    ]) {
      cpSync(path, join(dir, path), { recursive: true });
    }
    symlinkSync(resolve("node_modules"), join(dir, "node_modules"), "dir");

    const password = randomUUID();
    const secret = join(dir, "password");
    writeFileSync(secret, password, { mode: 0o600 });
    execFileSync(join(bin, "initdb"), [
      "-D",
      data,
      "-U",
      "postgres",
      "--encoding=UTF8",
      "--locale=C",
      "--auth=scram-sha-256",
      "--no-sync",
      "--pwfile",
      secret,
    ]);
    rmSync(secret);
    const dbPort = await port();
    execFileSync(pgctl, [
      "-D",
      data,
      "-l",
      join(dir, "postgres.log"),
      "-o",
      `-h ${host} -p ${dbPort} -F -c unix_socket_directories=''`,
      "-w",
      "start",
    ]);
    const db = `postgresql://postgres:${password}@${host}:${dbPort}/postgres`;
    const appPort = await port();
    const url = `http://${host}:${appPort}`;
    // Playwright passes the temporary origins to its workers.
    process.env.DATABASE_URL = db;
    process.env.DATABASE_URL_UNPOOLED = db;
    process.env.NEXTAUTH_URL = url;
    const env = {
      ...process.env,
      SKIP_ENV_VALIDATION: "",
      NEXT_TELEMETRY_DISABLED: "1",
      NEXTAUTH_SECRET: randomUUID(),
      GOOGLE_CLIENT_ID: "test-client",
      GOOGLE_CLIENT_SECRET: "test-secret",
      RESEND_API_KEY: "e2e-resend",
      INVITE_EMAIL_FROM: "invites@example.test",
      PUSHER_APP_ID: "e2e",
      PUSHER_KEY: "e2e",
      PUSHER_SECRET: "e2e",
      PUSHER_CLUSTER: "us3",
      NEXT_PUBLIC_PUSHER_KEY: "e2e",
      NEXT_PUBLIC_PUSHER_CLUSTER: "us3",
    };
    function run(
      args: string[],
      nodeEnv: "test" | "production" = "production",
    ) {
      execFileSync("pnpm", args, {
        cwd: dir,
        stdio: "inherit",
        env: { ...env, NODE_ENV: nodeEnv },
      });
    }
    run(["prisma", "migrate", "deploy"]);
    run(["test"], "test");
    run(["build"]);
    const preload = pathToFileURL(resolve("tests/e2e/services.js")).href;
    next = spawn(
      process.execPath,
      [
        "--import",
        preload,
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        host,
        "-p",
        String(appPort),
      ],
      {
        cwd: dir,
        env: { ...env, NODE_ENV: "production" },
        stdio: ["ignore", "ignore", "inherit"],
      },
    );
    await expect
      .poll(
        async () => {
          if (next?.exitCode != null)
            throw new Error("Next.js exited before serving the test app");
          return fetch(url + "/api/health").then(
            (r) => r.ok,
            () => false,
          );
        },
        { timeout: 30_000, message: "Waiting for the test app and database" },
      )
      .toBe(true);
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
