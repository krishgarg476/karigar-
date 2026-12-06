import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { hashPassword, passwordIsValid, type Role } from "./identity.ts";
import { registerEditorialMedia } from "./editorial-media.ts";
import { showcaseMakers } from "./showcase-content.ts";
import { seedShowcase } from "./showcase-seed.ts";

const accounts: [string, string, Role][] = [
  ["buyer", "Demo Buyer", "buyer"],
  ["reader", "Demo Reader", "buyer"],
  ["artisan", "Demo Artisan", "artisan"],
  ["river-artisan", "Demo River Loom Artisan", "artisan"],
  ["river-coordinator", "Demo River Loom Coordinator", "coordinator"],
  ["coordinator", "Demo Coordinator", "coordinator"],
  ["admin", "Demo Central Admin", "admin"],
];

export async function seed(
  db: PGlite,
  password: string,
  { showcase = false } = {},
) {
  if (!passwordIsValid(password))
    throw new Error("Demo passwords must have 12–128 characters.");
  const additional: [string, string, Role][] = showcase
    ? showcaseMakers.map(({ slug, name }) => [
        slug,
        name + " · Demo Artisan",
        "artisan",
      ])
    : [];
  const fixtures = await Promise.all(
    [...accounts, ...additional].map(async ([alias, name, role]) => ({
      email: alias + "@karigar.test",
      name,
      role,
      hash: await hashPassword(password),
    })),
  );
  const [sql, image] = await Promise.all([
    readFile("database/seed.sql", "utf8"),
    readFile("database/fixtures/thread-study.png"),
  ]);
  return db.transaction(async (tx) => {
    const created: string[] = [];
    for (const { email, name, role, hash } of fixtures) {
      const result = await tx.query(
        `INSERT INTO karigar.accounts(email,display_name,role,password_hash)
        VALUES ($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING RETURNING id`,
        [email, name, role, hash],
      );
      if (result.rows.length) created.push(email);
      const match = await tx.query(
        "SELECT id FROM karigar.accounts WHERE email=$1 AND role=$2",
        [email, role],
      );
      if (!match.rows.length)
        throw new Error(
          "Fixture identity already has a different role: " + email,
        );
    }
    await tx.exec(sql);
    await tx.query(
      `INSERT INTO karigar.media
      (slug,story_slug,mime,content,alt,provenance,license,visibility)
      VALUES
        ('thread-study','a-window-of-cloth','image/png',$1,'Illustrative woven lines in indigo and ochre','Original synthetic demo artwork','Project demo use','public'),
        ('review-study','a-window-of-cloth','image/png',$1,'Private illustrative pattern study','Original synthetic demo artwork','Project demo use','review'),
        ('clay-reference','clay-and-light','image/png',$1,'Internal illustrative pattern reference','Original synthetic demo artwork','Project demo use','private')
      ON CONFLICT DO NOTHING`,
      [image],
    );
    await registerEditorialMedia(tx);
    if (showcase) await seedShowcase(tx);
    return created;
  });
}
