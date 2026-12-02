# PocketBase 0.40.6 Migration API Reference

Generated from `pocketbase/pb_data/types.d.ts` - the official PB 0.40.6 TypeScript types.

## Critical API Change

**PB 0.40.6 uses `fields:` array instead of `schema:` array** for defining collection fields. The old `schema:` API is deprecated and fields declared with it are silently dropped.

### Old (Broken) Format:
```javascript
const collection = new Collection({
  name: "example",
  schema: [
    { name: "title", type: "text", required: true, options: { min: 1, max: 100 } }
  ]
});
```

### New (Correct) Format:
```javascript
const collection = new Collection({
  name: "example",
  fields: [
    { name: "title", type: "text", required: true, min: 1, max: 100 }
  ]
});
```

---

## Field Type Specifications

### Common Base Properties (all fields)
```typescript
{
  name: string,           // Required - unique field name
  type: string,           // Required - "text" | "select" | "relation" | "date" | "json" | "number" | "bool" | "editor" | "url" | "email" | "file" | "autodate" | "password"
  id?: string,            // Auto-generated from name if not provided
  system?: boolean,       // Prevents renaming/removal (default: false)
  hidden?: boolean,       // Hides from API response (default: false)
  presentable?: boolean,  // Used in relation preview label (default: false)
  help?: string,          // Extra text shown in Dashboard UI
  required?: boolean      // Requires non-empty value (default: false)
}
```

---

### TextField (`type: "text"`)
```typescript
{
  name: string,
  type: "text",
  required?: boolean,
  min?: number,           // Minimum string length (0 = no limit)
  max?: number,           // Maximum string length (0 = default 5000)
  pattern?: string,       // Regex pattern to match against value
  autogeneratePattern?: string,  // Regex for auto-generation on create
  primaryKey?: boolean    // Marks as primary key (only 1 per collection)
}
```

### SelectField (`type: "select"`)
```typescript
{
  name: string,
  type: "select",
  required?: boolean,
  values: string[],       // Required - list of accepted values
  maxSelect?: number      // Max selections (1 = single, >1 = multiple, default: 1)
}
```

### RelationField (`type: "relation"`)
```typescript
{
  name: string,
  type: "relation",
  required?: boolean,
  collectionId: string,   // Required - ID of related collection
  cascadeDelete?: boolean, // Delete root when all relations deleted (default: false)
  minSelect?: number,     // Minimum linked records (0 = no limit)
  maxSelect?: number      // Maximum linked records (1 = single, >1 = multiple, default: 1)
}
```

### DateField (`type: "date"`)
```typescript
{
  name: string,
  type: "date",
  required?: boolean,
  min?: string,           // Min date (ISO 8601 / types.DateTime) - empty = no limit
  max?: string            // Max date (ISO 8601 / types.DateTime) - empty = no limit
}
```

### JSONField (`type: "json"`)
```typescript
{
  name: string,
  type: "json",
  required?: boolean,
  maxSize?: number        // Max size in bytes (0 = default 1MB)
}
```

### NumberField (`type: "number"`)
```typescript
{
  name: string,
  type: "number",
  required?: boolean,
  min?: number,           // Minimum value (undefined = no limit)
  max?: number,           // Maximum value (undefined = no limit)
  onlyInt?: boolean       // Require integer values (default: false)
}
```

### BoolField (`type: "bool"`)
```typescript
{
  name: string,
  type: "bool",
  required?: boolean      // Requires value to be true
}
```

### EditorField (`type: "editor"`)
```typescript
{
  name: string,
  type: "editor",
  required?: boolean,
  maxSize?: number        // Max size in bytes (0 = default 1MB, up to 2^53-1)
}
```

### URLField (`type: "url"`)
```typescript
{
  name: string,
  type: "url",
  required?: boolean,
  exceptDomains?: string[],  // URL domain must NOT be in this list
  onlyDomains?: string[]     // URL domain must be in this list
  // Note: exceptDomains and onlyDomains are mutually exclusive
}
```

### EmailField (`type: "email"`)
```typescript
{
  name: string,
  type: "email",
  required?: boolean
}
```

### FileField (`type: "file"`)
```typescript
{
  name: string,
  type: "file",
  required?: boolean,
  maxSize?: number,       // Max size per file in bytes (0 = no limit, up to 2^53-1)
  maxSelect?: number,     // Max files (1 = single, >1 = multiple, default: 1)
  mimeTypes?: string[]    // Allowed MIME types (empty = all allowed)
}
```

### AutodateField (`type: "autodate"`)
```typescript
{
  name: string,
  type: "autodate",
  onCreate?: boolean,     // Auto-set current datetime on record create (default: false)
  onUpdate?: boolean      // Auto-set current datetime on record update (default: false)
}
```

---

## Migration Structure

```javascript
migrate((app) => {
  // UP: Create/modify collections
  const collection = new Collection({
    name: "collection_name",
    type: "base",
    system: false,
    fields: [
      // ... field definitions using NEW format above
    ],
    indexes: [],           // SQL indexes (optional)
    listRule: "...",       // PB filter rule for listing
    viewRule: "...",       // PB filter rule for viewing
    createRule: "...",     // PB filter rule for creating
    updateRule: "...",     // PB filter rule for updating
    deleteRule: "..."      // PB filter rule for deleting (null = no one)
  });
  app.save(collection);
  
  // Seed data if needed
  const record = new Record(collection);
  record.set("field_name", "value");
  app.save(record);
}, (app) => {
  // DOWN: Delete collections in reverse dependency order
  const collections = ["child_collection", "parent_collection"];
  for (const name of collections) {
    const coll = app.findCollectionByNameOrId(name);
    if (coll) app.delete(coll);
  }
});
```

---

## Collection Rules Syntax

Rules use PocketBase filter syntax:
- `@request.auth.id != ""` - authenticated users only
- `@request.auth.id = author` - owner only (where `author` is a relation field)
- `status = "public"` - public read access
- `""` (empty string) - public access for listRule/viewRule

---

## Key Differences from Old API

| Old (schema) | New (fields) |
|---|---|
| `schema: [{ name, type, options: { min, max, values, ... } }]` | `fields: [{ name, type, min, max, values, ... }]` |
| Options nested in `options` object | Options at top level of field object |
| `unique: true` in options | Not in field - use unique index or application logic |
| `relation` used `collectionName` | Must use `collectionId` (collection ID, not name) |

---

## Field Creation Best Practices

1. **Always use `fields:` not `schema:`**
2. **Relation fields must use `collectionId`** - get it via `app.findCollectionByNameOrId("name").id`
3. **Select fields require `values: []` array**
4. **Text fields: use `min`, `max`, `pattern` at top level (not in options)**
5. **Number fields: use `min`, `max`, `onlyInt` at top level**
6. **Date fields: use `min`, `max` as ISO strings or empty for no limit**
7. **Editor fields: use `maxSize` for content size limit**
7. **File fields: use `maxSize`, `maxSelect`, `mimeTypes`**
8. **Autodate: use `onCreate`, `onUpdate` booleans**

---

## Verification Checklist

After running migrations, verify via Admin API (`/api/collections/{name}`):
- [ ] Collection exists
- [ ] `fields` array length > 1 (more than just `id`)
- [ ] Each expected field present with correct `type`
- [ ] Field options match specification (min, max, values, etc.)
- [ ] Rules applied correctly
- [ ] Indexes created (if any)