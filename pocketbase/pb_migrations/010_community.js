migrate((app) => {
  const memberProfiles = app.findCollectionByNameOrId("member_profiles");
  // Community discussions
  const discussions = new Collection({
    name: "discussions",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "title", type: "text", required: true, min: 1, max: 300 },
      { name: "author", type: "relation", required: true, collectionId: memberProfiles.id, cascadeDelete: false, minSelect: 1, maxSelect: 1 },
      { name: "status", type: "select", required: true, values: ["open", "closed", "pinned", "archived"], maxSelect: 1 },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_discussions_public_id ON discussions (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(discussions);

  // Discussion posts - no self-reference on creation
  const posts = new Collection({
    name: "posts",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "discussion", type: "relation", required: true, collectionId: discussions.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "author", type: "relation", required: true, collectionId: memberProfiles.id, cascadeDelete: false, minSelect: 1, maxSelect: 1 },
      { name: "content", type: "editor", required: true },
      { name: "created_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_posts_public_id ON posts (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(posts);

  // Add self-referencing parent_post field after collection exists
  const postsCollection = app.findCollectionByNameOrId("posts");
  postsCollection.fields.add(new RelationField({
    name: "parent_post",
    type: "relation",
    required: false,
    collectionId: postsCollection.id,
    cascadeDelete: false,
    minSelect: 0,
    maxSelect: 1,
  }));
  app.save(postsCollection);

  // Proposals
  const proposals = new Collection({
    name: "proposals",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "locale", type: "select", required: true, values: ["id", "en", "ar"], maxSelect: 1 },
      { name: "title", type: "text", required: true, min: 1, max: 300 },
      { name: "description", type: "editor", required: true },
      { name: "author", type: "relation", required: true, collectionId: memberProfiles.id, cascadeDelete: false, minSelect: 1, maxSelect: 1 },
      { name: "status", type: "select", required: true, values: ["draft", "submitted", "voting", "approved", "rejected", "implemented"], maxSelect: 1 },
      { name: "created_at", type: "date", required: true },
      { name: "voting_starts_at", type: "date", required: false },
      { name: "voting_ends_at", type: "date", required: false },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_proposals_public_id ON proposals (public_id)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: "@request.auth.id != \"\"",
    deleteRule: null,
  });
  app.save(proposals);

  // Votes
  const votes = new Collection({
    name: "votes",
    type: "base",
    system: false,
    fields: [
      { name: "public_id", type: "text", required: true, min: 1, max: 100 },
      { name: "proposal", type: "relation", required: true, collectionId: proposals.id, cascadeDelete: true, minSelect: 1, maxSelect: 1 },
      { name: "voter", type: "relation", required: true, collectionId: memberProfiles.id, cascadeDelete: false, minSelect: 1, maxSelect: 1 },
      { name: "choice", type: "select", required: true, values: ["approve", "reject", "abstain"], maxSelect: 1 },
      { name: "rationale", type: "text", required: false },
      { name: "voted_at", type: "date", required: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_votes_public_id ON votes (public_id)",
      "CREATE UNIQUE INDEX idx_votes_proposal_voter ON votes (proposal, voter)",
    ],
    listRule: "@request.auth.id != \"\"",
    viewRule: "@request.auth.id != \"\"",
    createRule: "@request.auth.id != \"\"",
    updateRule: null,
    deleteRule: null,
  });
  app.save(votes);
}, (app) => {
  const collections = ["votes", "proposals", "posts", "discussions"];
  for (const name of collections) {
    const coll = app.findCollectionByNameOrId(name);
    if (coll) app.delete(coll);
  }
});