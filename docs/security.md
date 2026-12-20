# Security

- All tables use RLS scoped by couple_id.
- Storage bucket `album-media` is private; access via signed URLs.
- Letters use SECURITY DEFINER RPC; direct SELECT dropped.
- Time capsules content delivered only after available_at.
- No secrets in client bundle.