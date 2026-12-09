import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  countByKind,
  createContactMessage,
  dbEnabled,
  getAboutContent,
  getHomeContent,
  getNextProject,
  getProjectBySlug,
  getSiteSettings,
  listContactReasons,
  listLegalSections,
  listProjects,
  listTeam,
} from "../src/lib/content";
import {
  listDemoContactMessages,
  resetDemoContactMessages,
} from "../src/lib/demo-data";

test("content selectors serve complete Alba Estudi demo data without DATABASE_URL", async () => {
  const prevDb = process.env.DATABASE_URL;
  const prevCmsUrl = process.env.ESHOBE_CMS_URL;
  const prevCmsKey = process.env.ESHOBE_API_KEY;
  delete process.env.DATABASE_URL;
  delete process.env.ESHOBE_CMS_URL;
  delete process.env.ESHOBE_API_KEY;

  try {
    assert.equal(dbEnabled(), false);

    const settings = await getSiteSettings();
    assert.equal(settings.studioName, "Alba Estudi");
    assert.equal(settings.clockLabel, "BCN");

    const home = await getHomeContent();
    assert.equal(home.mosaic.length, 16);

    const allProjects = await listProjects();
    assert.equal(allProjects.length, 6);

    const objectProjects = await listProjects("object");
    assert.deepEqual(
      objectProjects.map((p) => p.slug),
      ["meridian-chair"],
    );

    const casa = await getProjectBySlug("casa-litoral");
    assert.ok(casa);
    assert.equal(casa.gallery.length, 4);
    assert.equal(await getProjectBySlug("missing-slug"), null);

    const next = await getNextProject(casa.sortOrder);
    assert.equal(next?.slug, "fonda-lofts");

    const counts = await countByKind();
    assert.deepEqual(counts, { project: 5, object: 1 });

    const about = await getAboutContent();
    assert.equal(about.stats.length, 4);
    assert.equal(about.services.length, 4);

    const team = await listTeam();
    assert.equal(team.length, 5);

    const legal = await listLegalSections();
    assert.equal(legal.length, 4);

    const reasons = await listContactReasons();
    assert.equal(reasons.length, 4);
  } finally {
    if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
    if (prevCmsUrl !== undefined) process.env.ESHOBE_CMS_URL = prevCmsUrl;
    if (prevCmsKey !== undefined) process.env.ESHOBE_API_KEY = prevCmsKey;
  }
});

test("createContactMessage persists messages in demo mode with sequential ids", async () => {
  const prevDb = process.env.DATABASE_URL;
  const prevCmsUrl = process.env.ESHOBE_CMS_URL;
  const prevCmsKey = process.env.ESHOBE_API_KEY;
  delete process.env.DATABASE_URL;
  delete process.env.ESHOBE_CMS_URL;
  delete process.env.ESHOBE_API_KEY;
  resetDemoContactMessages();

  try {
    const first = await createContactMessage({
      reason: "New commission",
      name: "Clara Puig",
      email: "clara@example.com",
      message: "Looking to discuss a coastal renovation project.",
    });
    const second = await createContactMessage({
      reason: "General",
      name: "Marc Soler",
      email: "marc@example.com",
      message: "Would love to visit Taller 06 next month.",
    });

    assert.equal(first.id, 1);
    assert.equal(second.id, 2);
    assert.equal(listDemoContactMessages().length, 2);
  } finally {
    resetDemoContactMessages();
    if (prevDb !== undefined) process.env.DATABASE_URL = prevDb;
    if (prevCmsUrl !== undefined) process.env.ESHOBE_CMS_URL = prevCmsUrl;
    if (prevCmsKey !== undefined) process.env.ESHOBE_API_KEY = prevCmsKey;
  }
});

test("all referenced demo media paths exist on disk under public/", async () => {
  const home = await getHomeContent();
  const projects = await listProjects();
  const about = await getAboutContent();
  const team = await listTeam();

  const mediaPaths = new Set<string>();
  for (const tile of home.mosaic) mediaPaths.add(tile.image);
  for (const project of projects) {
    mediaPaths.add(project.cardImage);
    mediaPaths.add(project.heroImage);
    mediaPaths.add(project.previewImage);
    const full = await getProjectBySlug(project.slug);
    for (const item of full?.gallery ?? []) mediaPaths.add(item.image);
  }
  mediaPaths.add(about.leadImage);
  for (const item of about.galleryImages) mediaPaths.add(item.image);
  for (const member of team) mediaPaths.add(member.photo);

  for (const rel of mediaPaths) {
    const fullPath = path.join(process.cwd(), "public", rel.replace(/^\/+/, ""));
    assert.ok(fs.existsSync(fullPath), `Missing public media asset: ${rel}`);
  }
});
