# PocketBase 0.40.6 Migration API Reference

Extracted from `pocketbase/pb_data/types.d.ts` — field interfaces for migrations using `fields:` array (not legacy `schema:`).

---

## Common Base Fields (all field types)

| Property | Type | Description |
|----------|------|-------------|
| `name` | `string` (required) | Unique field name |
| `id` | `string` | Auto-generated stable identifier |
| `system` | `boolean` | Prevents renaming/removal |
| `hidden` | `boolean` | Hides field from API response |
| `presentable` | `boolean` | Dashboard UI hint for relation preview |
| `help` | `string` | Extra text shown in Dashboard under field input |
| `required` | `boolean` | Requires non-zero/non-empty value |

---

## TextField

```typescript
interface TextField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  min: number;           // min characters (0 = no limit)
  max: number;           // max characters (0 = default 5000)
  pattern: string;       // regex pattern (empty = skip)
  autogeneratePattern: string; // regex for auto-generation
  required: boolean;
  primaryKey: boolean;   // single primary key per collection
}
```

**Setter modifiers:** `fieldName:autogenerate` — generates random string from pattern.

---

## SelectField

```typescript
interface SelectField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  values: string[];      // REQUIRED: list of accepted values
  maxSelect: number;     // >1 = multiple select, ≤1 = single (default)
  required: boolean;
}
```

**Setter modifiers:** `fieldName+`, `+fieldName`, `fieldName-` for append/prepend/subtract.

---

## RelationField

```typescript
interface RelationField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  collectionId: string;      // REQUIRED: related collection ID
  cascadeDelete: boolean;    // delete root when all relations deleted
  minSelect: number;         // min relations (0/negative = no limit)
  maxSelect: number;         // >1 = multiple, ≤1 = single (default)
  required: boolean;
}
```

**Setter modifiers:** `fieldName+`, `+fieldName`, `fieldName-` for append/prepend/subtract.

---

## DateField

```typescript
interface DateField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  min: types.DateTime;   // min allowed (empty = skip)
  max: types.DateTime;   // max allowed (empty = skip)
  required: boolean;     // requires non-zero DateTime
}
```

---

## JSONField

```typescript
interface JSONField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  maxSize: number;       // max bytes (0 = default 1MB)
  required: boolean;     // requires non-empty JSON (not null/""/[]/{})
}
```

---

## NumberField

```typescript
interface NumberField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  min?: number;          // min value (nil = skip)
  max?: number;          // max value (nil = skip)
  onlyInt: boolean;      // requires integer
  required: boolean;     // requires non-zero
}
```

**Setter modifiers:** `fieldName+`, `fieldName-` for increment/decrement.

---

## BoolField

```typescript
interface BoolField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  required: boolean;     // requires value = true
}
```

---

## EditorField

```typescript
interface EditorField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  maxSize: number;       // max bytes (0 = default ~5MB)
  convertURLs: boolean;  // TinyMCE URL conversion
  required: boolean;     // requires non-empty string
}
```

---

## URLField

```typescript
interface URLField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  exceptDomains: string[]; // domains to exclude (exclusive with onlyDomains)
  onlyDomains: string[];   // domains to require (exclusive with exceptDomains)
  required: boolean;
}
```

---

## EmailField

```typescript
interface EmailField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  exceptDomains: string[]; // domains to exclude (exclusive with onlyDomains)
  onlyDomains: string[];   // domains to require (exclusive with exceptDomains)
  required: boolean;
}
```

---

## FileField

```typescript
interface FileField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  maxSize: number;       // max single file bytes (0 = default 5MB)
  maxSelect: number;     // >1 = multiple files
  mimeTypes: string[];   // allowed mime types (empty = any)
  thumbs: string[];      // thumbnail formats (WxH, WxHt, WxHb, WxHf, 0xH, Wx0)
  protected: boolean;    // requires file token for access
  required: boolean;     // requires at least one file
}
```

**Setter modifiers:** `fieldName+`, `+fieldName`, `fieldName-` for append/prepend/subtract.

---

## AutodateField

```typescript
interface AutodateField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  onCreate: boolean;     // auto-set on record create
  onUpdate: boolean;     // auto-set on record update
}
```

> Requires at least one of `onCreate` or `onUpdate` to be `true`.

---

## PasswordField (internal/system use)

```typescript
interface PasswordField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  pattern: string;       // regex pattern
  min: number;           // min length
  max: number;           // max length (0 = fallback 71)
  cost: number;          // bcrypt cost (0 = DefaultCost)
  required: boolean;
}
```

---

## GeoPointField

```typescript
interface GeoPointField {
  name: string;
  id?: string;
  system?: boolean;
  hidden?: boolean;
  presentable?: boolean;
  help?: string;
  required: boolean;     // requires non-zero coordinates
}
```

---

## Migration Pattern (v0.40.6)

```javascript
migrate((app) => {
  const collection = new Collection({
    name: "collection_name",
    type: "base",           // or "auth", "view"
    system: false,
    fields: [
      // Field objects using interfaces above
      { name: "field_name", type: "text", required: true, min: 1, max: 100, ... },
      { name: "related", type: "relation", collectionId: "other_collection_id", cascadeDelete: true, ... },
    ],
    indexes: [],            // SQL indexes (optional)
    listRule: "...",        // access rules
    viewRule: "...",
    createRule: "...",
    updateRule: "...",
    deleteRule: "...",
  });
  app.save(collection);
}, (app) => {
  const coll = app.findCollectionByNameOrId("collection_name");
  if (coll) app.delete(coll);
});
```

---

## Key Differences from Legacy `schema:` Format

| Legacy `schema:` | Current `fields:` |
|------------------|-------------------|
| Array of raw objects | Array of field objects with typed interfaces |
| No type safety | Full TypeScript interfaces in `types.d.ts` |
| Limited validation options | Rich options per field type (see above) |
| Manual index SQL | Same, but fields have proper types |

---

## Collections in This Project (14 total)

All content collections include `locale` SelectField with `values: ["id", "en", "ar"]`:

1. **roles** — RBAC roles
2. **permissions** — granular permissions
3. **role_permissions** — junction
4. **member_profiles** — user profiles
5. **user_roles** — junction
6. **concepts** — concept entities
7. **concept_revisions** — concept versioning
8. **ontologies** — ontology definitions
9. **taxonomies** — taxonomy trees
10. **classifications** — concept↔taxonomy links
11. **relationship_types** — relation vocab
12. **concept_relationships** — concept graph edges
13. **file_metadata** — file tracking
14. **research_claims** — research claims
15. **research_interpretations** — interpretations
16. **research_hypotheses** — hypotheses
17. **research_conclusions** — conclusions
18. **research_revisions** — research versioning
19. **document_revisions** — document versioning
20. **knowledge_documents** — rich text documents
21. **sources** — citations (CSL/BibTeX)
22. **research_projects** — project workspaces
23. **discussions** — community discussions
24. **posts** — threaded posts
25. **proposals** — governance proposals
26. **votes** — vote records
27. **moderation_actions** — moderation log
28. **audit_log** — immutable audit trail
29. **scheduled_publishing** — publish scheduler
30. **publication_rollback** — rollback snapshots

---

*Generated from PocketBase 0.40.6 `types.d.ts` — do not edit manually.*