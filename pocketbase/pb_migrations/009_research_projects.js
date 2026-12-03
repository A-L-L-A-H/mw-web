migrate((app) => {
  const researchProjects = new Collection({
    name: "research_projects",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100, presentable: true },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "title", type: "text", required: true, min: 1, max: 300 },
      { name: "description", type: "editor", required: false, maxSize: 5242880, convertURLs: true },
      { name: "status", type: "select", required: true, values: ["proposed", "active", "completed", "archived"], maxSelect: 1 },
      { name: "lead_public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "started_at", type: "date", required: true },
      { name: "completed_at", type: "date", required: false },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_research_projects_public_id ON research_projects (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(researchProjects);
}, (app) => {
  const coll = app.findCollectionByNameOrId("research_projects");
  if (coll) app.delete(coll);
});